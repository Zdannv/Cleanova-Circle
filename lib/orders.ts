import prisma from "./prisma";
import { coreApi } from "./midtrans";
import { sendInvoiceEmail } from "./mail";
import { notify } from "./notify";
import { orderNumber } from "./order-status";
import { alertAdminsPaidOrder, type StockAfterSale } from "./admin-alerts";
import { reportError } from "./error-report";

/**
 * Sinkronisasi status pembayaran sebuah Order langsung dari Midtrans Core API.
 *
 * Dipakai oleh:
 *  - Webhook Midtrans (saat server Midtrans mengirim notifikasi)
 *  - Endpoint verifikasi frontend (fallback saat webhook tidak bisa menjangkau
 *    localhost / belum dikonfigurasi)
 *
 * Alur status:
 *  - Pembayaran lunas (settlement / capture+accept) -> order langsung jadi PACKED
 *    (otomatis "dikemas"), stok dikurangi sekali, dan email invoice dikirim.
 *  - Gagal (deny/cancel/expire/failure/refund/chargeback) -> CANCELLED.
 *  - Masih pending -> biarkan PENDING.
 *
 * Idempoten: aman dipanggil berkali-kali (webhook + frontend bisa dobel).
 */

type SyncResult = {
  ok: boolean;
  status?: string;
  changed?: boolean;
  reason?: string;
};

function isPaidStatus(transactionStatus?: string, fraudStatus?: string): boolean {
  if (transactionStatus === "settlement") return true;
  if (transactionStatus === "capture" && fraudStatus === "accept") return true;
  return false;
}

function isFailedStatus(transactionStatus?: string): boolean {
  return (
    transactionStatus === "deny" ||
    transactionStatus === "cancel" ||
    transactionStatus === "expire" ||
    transactionStatus === "failure"
  );
}

/** Batalkan pesanan yang belum dibayar dan kabari pemilik akunnya. False bila statusnya sudah bukan PENDING. */
export async function cancelUnpaidOrder(orderId: string, userId: string | null): Promise<boolean> {
  const res = await prisma.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
  if (res.count === 0) return false;
  await notify(userId, {
    type: "order",
    title: `Pesanan #${orderNumber(orderId)} dibatalkan`,
    body: "Pembayarannya tidak berhasil atau batas waktunya sudah lewat. Produknya masih bisa kamu pesan lagi.",
    href: `/shop/pesanan/${orderId}`,
  });
  return true;
}

export async function syncOrderPaymentStatus(orderId: string): Promise<SyncResult> {
  if (!orderId) return { ok: false, reason: "no orderId" };

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { OrderItem: true },
  });
  if (!order) return { ok: false, reason: "order not found" };

  // Hanya pesanan PENDING yang perlu disinkron.
  if (order.status !== "PENDING") {
    return { ok: true, status: order.status, changed: false, reason: "already settled" };
  }

  // Tanya status resmi ke Midtrans.
  let midtrans: { transaction_status?: string; fraud_status?: string; gross_amount?: string | number } | undefined;
  try {
    midtrans = await coreApi.transaction.status(orderId);
  } catch (err) {
    // 404 = transaksi belum ada di Midtrans (belum bayar). Bukan error fatal.
    console.warn(`[orders] gagal cek status Midtrans untuk ${orderId}:`, err instanceof Error ? err.message : err);
    return { ok: false, status: order.status, changed: false, reason: "midtrans status unavailable" };
  }

  const txStatus = midtrans?.transaction_status;
  const fraud = midtrans?.fraud_status;

  // Validasi nominal (cegah manipulasi).
  const gross = Number(midtrans?.gross_amount);
  if (Number.isFinite(gross) && gross !== order.totalAmount) {
    await reportError("Pembayaran: nominal Midtrans tidak cocok", new Error(`gross_amount ${gross} != totalAmount ${order.totalAmount}`), { orderId });
    return { ok: false, status: order.status, changed: false, reason: "amount mismatch" };
  }

  // PEMBAYARAN LUNAS -> PACKED
  if (isPaidStatus(txStatus, fraud)) {
    // Webhook & verifikasi browser bisa datang bersamaan. Transisi bersyarat (status masih PENDING)
    // di dalam satu transaksi menjamin stok & kuota voucher hanya dikurangi sekali.
    //
    // Uang sudah masuk, jadi pesanan tetap diproses walau stok ternyata kurang (dua pembeli membayar
    // unit terakhir bersamaan). Stok dibiarkan minus sebagai penanda, dan admin langsung diberi tahu.
    const claimed = await prisma.$transaction(async (tx) => {
      const res = await tx.order.updateMany({
        where: { id: orderId, status: "PENDING" },
        data: { status: "PACKED", paidAt: new Date() },
      });
      if (res.count === 0) return null;
      const stock: StockAfterSale[] = [];
      for (const it of order.OrderItem) {
        const p = await tx.product.update({
          where: { id: it.productId },
          data: { stock: { decrement: it.quantity } },
          select: { name: true, stock: true },
        });
        stock.push(p);
      }
      if (order.voucherCode) {
        await tx.voucher.updateMany({ where: { code: order.voucherCode }, data: { usedCount: { increment: 1 } } });
      }
      return stock;
    });

    if (!claimed) return { ok: true, status: "PACKED", changed: false, reason: "already processed" };
    if (claimed.some((s) => s.stock < 0)) {
      console.warn(`[orders] stok minus setelah pesanan ${orderId}:`, claimed.filter((s) => s.stock < 0));
    }

    await notify(order.userId, {
      type: "order",
      title: `Pembayaran diterima — pesanan #${orderNumber(order.id)} sedang dikemas`,
      body: "Kami kabari lagi begitu paketnya dikirim.",
      href: `/shop/pesanan/${order.id}`,
    });

    // Kirim email invoice (best-effort).
    if (order.shippingEmail) {
      try {
        const sent = await sendInvoiceEmail(order.shippingEmail, {
          orderId: order.id,
          customerName: order.shippingName,
          totalAmount: order.totalAmount,
          shippingCost: order.shippingCost,
          discountAmount: order.discountAmount,
          voucherCode: order.voucherCode,
          shippingAddress: order.shippingAddress,
          items: order.OrderItem.map((it) => ({ name: it.name, price: it.price, quantity: it.quantity })),
        });
        if (!sent.success) await reportError("Email invoice gagal dikirim", sent.error ?? "unknown", { orderId });
      } catch (err) {
        await reportError("Email invoice gagal dikirim", err, { orderId });
      }
    }

    await alertAdminsPaidOrder(order, claimed);

    return { ok: true, status: "PACKED", changed: true };
  }

  // GAGAL -> CANCELLED (stok tidak perlu dikembalikan: stok baru dikurangi saat lunas).
  if (isFailedStatus(txStatus)) {
    return { ok: true, status: "CANCELLED", changed: await cancelUnpaidOrder(orderId, order.userId) };
  }

  // Masih pending — tidak ada perubahan.
  return { ok: true, status: order.status, changed: false, reason: "still pending" };
}
