import prisma from "./prisma";
import { coreApi } from "./midtrans";
import { sendInvoiceEmail } from "./mail";
import { notify } from "./notify";
import { orderNumber } from "./order-status";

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
    console.warn(`[orders] gross_amount mismatch untuk ${orderId}: ${gross} != ${order.totalAmount}`);
    return { ok: false, status: order.status, changed: false, reason: "amount mismatch" };
  }

  // PEMBAYARAN LUNAS -> PACKED
  if (isPaidStatus(txStatus, fraud)) {
    // Webhook & verifikasi browser bisa datang bersamaan. Transisi bersyarat (status masih PENDING)
    // di dalam satu transaksi menjamin stok & kuota voucher hanya dikurangi sekali.
    const claimed = await prisma.$transaction(async (tx) => {
      const res = await tx.order.updateMany({
        where: { id: orderId, status: "PENDING" },
        data: { status: "PACKED", paidAt: new Date() },
      });
      if (res.count === 0) return false;
      for (const it of order.OrderItem) {
        await tx.product.update({ where: { id: it.productId }, data: { stock: { decrement: it.quantity } } });
      }
      if (order.voucherCode) {
        await tx.voucher.updateMany({ where: { code: order.voucherCode }, data: { usedCount: { increment: 1 } } });
      }
      return true;
    });

    if (!claimed) return { ok: true, status: "PACKED", changed: false, reason: "already processed" };

    await notify(order.userId, {
      type: "order",
      title: `Pembayaran diterima — pesanan #${orderNumber(order.id)} sedang dikemas`,
      body: "Kami kabari lagi begitu paketnya dikirim.",
      href: `/shop/pesanan/${order.id}`,
    });

    // Kirim email invoice (best-effort).
    if (order.shippingEmail) {
      try {
        await sendInvoiceEmail(order.shippingEmail, {
          orderId: order.id,
          customerName: order.shippingName,
          totalAmount: order.totalAmount,
          shippingCost: order.shippingCost,
          discountAmount: order.discountAmount,
          voucherCode: order.voucherCode,
          shippingAddress: order.shippingAddress,
          items: order.OrderItem.map((it) => ({ name: it.name, price: it.price, quantity: it.quantity })),
        });
      } catch (err) {
        console.error(`[orders] gagal kirim invoice email ${orderId}:`, err);
      }
    }

    return { ok: true, status: "PACKED", changed: true };
  }

  // GAGAL -> CANCELLED (stok tidak perlu dikembalikan: stok baru dikurangi saat lunas).
  if (isFailedStatus(txStatus)) {
    const res = await prisma.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
    return { ok: true, status: "CANCELLED", changed: res.count > 0 };
  }

  // Masih pending — tidak ada perubahan.
  return { ok: true, status: order.status, changed: false, reason: "still pending" };
}
