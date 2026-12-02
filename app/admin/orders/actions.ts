"use server";

import prisma from "../../../lib/prisma";
import { requireAdmin } from "../../../lib/auth-guards";
import { revalidatePath } from "next/cache";
import { sendOrderStatusEmail } from "../../../lib/mail";
import { createBiteshipOrder } from "../../../lib/biteship";
import { notify } from "../../../lib/notify";
import { orderNumber } from "../../../lib/order-status";
import { completeShippedOrder, refreshTracking } from "../../../lib/tracking";
import { Prisma } from "../../../generated/prisma/client";
import type { OrderStatus } from "../../../generated/prisma/enums";

const ALL_STATUSES: OrderStatus[] = [
  "PENDING",
  "PAID",
  "PACKED",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED",
];

// Transisi status yang diizinkan (fulfillment manual oleh admin).
// Pembayaran lunas otomatis -> PACKED (lewat webhook / verify), jadi admin
// mulai dari PACKED. Tidak ada lagi PENDING/PAID manual.
const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CANCELLED"],
  PAID: ["PACKED", "SHIPPED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export async function updateOrderStatusAction(
  orderId: string,
  newStatus: string,
  trackingNumber?: string
) {
  await requireAdmin();

  if (!ALL_STATUSES.includes(newStatus as OrderStatus)) {
    throw new Error("Status tidak valid.");
  }
  const target = newStatus as OrderStatus;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, userId: true, status: true, shippingEmail: true, shippingName: true, trackingNumber: true, courier: true, shippedAt: true },
  });
  if (!order) {
    throw new Error("Pesanan tidak ditemukan.");
  }

  const trimmedTracking = trackingNumber?.trim() || "";

  // Mengirim wajib pakai resi — tidak mungkin kirim tanpa nomor resi.
  if (target === "SHIPPED" && !trimmedTracking && !order.trackingNumber) {
    throw new Error("Nomor resi wajib diisi sebelum pesanan dikirim.");
  }

  // Kalau status sama tapi ada resi baru, tetap simpan resinya.
  if (order.status === target && !trimmedTracking) {
    return;
  }
  if (order.status !== target) {
    const allowed = ALLOWED_TRANSITIONS[order.status] || [];
    if (!allowed.includes(target)) {
      throw new Error(`Tidak bisa mengubah status dari ${order.status} ke ${target}.`);
    }
  }

  if (target === "COMPLETED" && order.status === "SHIPPED") {
    await completeShippedOrder(orderId);
    revalidatePath("/admin/orders");
    revalidatePath(`/shop/pesanan/${orderId}`);
    return;
  }

  // Membatalkan pesanan yang sudah lunas: kembalikan stok & kuota voucher (refund dana dilakukan manual di dashboard Midtrans).
  if (target === "CANCELLED" && (order.status === "PAID" || order.status === "PACKED")) {
    const full = await prisma.order.findUnique({ where: { id: orderId }, select: { voucherCode: true, OrderItem: { select: { productId: true, quantity: true } } } });
    await prisma.$transaction([
      ...(full?.OrderItem ?? []).map((it) => prisma.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } })),
      ...(full?.voucherCode ? [prisma.voucher.updateMany({ where: { code: full.voucherCode, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } })] : []),
    ]);
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      status: target,
      // Resi baru = riwayat paket lama tidak berlaku lagi.
      ...(trimmedTracking && trimmedTracking !== order.trackingNumber
        ? { trackingNumber: trimmedTracking, biteshipTrackingId: null, trackingInfo: Prisma.DbNull, trackingCheckedAt: null }
        : {}),
      ...(target === "SHIPPED" && !order.shippedAt ? { shippedAt: new Date() } : {}),
    },
  });

  // Notifikasi di dalam web untuk pembeli yang punya akun.
  if (order.status !== target) {
    const no = orderNumber(order.id);
    if (target === "SHIPPED") {
      await notify(order.userId, { type: "order", title: `Pesanan #${no} sudah dikirim`, body: `Resi: ${trimmedTracking || order.trackingNumber || "-"}`, href: `/shop/pesanan/${order.id}` });
    } else if (target === "CANCELLED") {
      await notify(order.userId, { type: "order", title: `Pesanan #${no} dibatalkan`, body: "Hubungi admin bila ada pertanyaan soal pengembalian dana.", href: `/shop/pesanan/${order.id}` });
    }
  }

  // Kirim email notifikasi untuk tahap fulfillment (best-effort).
  if (order.shippingEmail && (target === "PACKED" || target === "SHIPPED")) {
    try {
      await sendOrderStatusEmail(order.shippingEmail, target, {
        orderId: order.id,
        customerName: order.shippingName,
        trackingNumber: trimmedTracking || order.trackingNumber,
        courier: order.courier,
      });
    } catch (err) {
       
      console.error("[orders] gagal kirim email status:", err);
    }
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/shop/pesanan/${orderId}`);
}

/**
 * Panggil kurir / pick-up via Biteship, lalu set status SHIPPED + simpan resi.
 * Mengembalikan { success, waybill?, error? } supaya UI bisa menampilkan hasil.
 */
export async function pickupBiteshipAction(orderId: string): Promise<{
  success: boolean;
  waybill?: string | null;
  error?: string;
}> {
  await requireAdmin();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { OrderItem: true },
  });
  if (!order) {
    return { success: false, error: "Pesanan tidak ditemukan." };
  }
  if (order.status !== "PACKED") {
    return { success: false, error: "Hanya pesanan berstatus Dikemas yang bisa di-pickup." };
  }
  if (!order.courier || !order.courierService) {
    return { success: false, error: "Data kurir pesanan tidak lengkap." };
  }

  const result = await createBiteshipOrder(
    {
      id: order.id,
      shippingName: order.shippingName,
      shippingPhone: order.shippingPhone,
      shippingEmail: order.shippingEmail,
      shippingAddress: order.shippingAddress,
      destinationAreaId: order.destinationAreaId,
      destinationPostalCode: null,
      courier: order.courier,
      courierService: order.courierService,
      notes: order.notes,
    },
    order.OrderItem.map((it) => ({
      name: it.name,
      value: it.price,
      quantity: it.quantity,
      weight: 500, // berat snapshot tidak tersimpan per-item; fallback aman 500g/unit
    }))
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  const waybill = result.waybill || result.trackingId || "";
  if (!waybill) {
    return { success: false, error: "Biteship tidak mengembalikan nomor resi." };
  }

  // Set status SHIPPED + simpan resi + kirim email resi ke pembeli.
  await updateOrderStatusAction(orderId, "SHIPPED", waybill);
  // Disimpan setelah resi, karena mengganti resi mengosongkan data pelacakan lama.
  if (result.trackingId) {
    await prisma.order.update({ where: { id: orderId }, data: { biteshipTrackingId: result.trackingId } });
  }

  return { success: true, waybill };
}

/** Tanya posisi paket ke Biteship sekarang (paling sering tiap 5 menit per pesanan — tiap cek berbayar). */
export async function refreshTrackingAction(orderId: string): Promise<{ ok: true; completed: boolean } | { ok: false; error: string }> {
  await requireAdmin();
  const r = await refreshTracking(orderId, 5 * 60 * 1000);
  revalidatePath("/admin/orders");
  if (r.error) return { ok: false, error: r.error };
  if (!r.checked) return { ok: false, error: "Baru saja dicek. Coba lagi beberapa menit lagi." };
  revalidatePath(`/shop/pesanan/${orderId}`);
  return { ok: true, completed: r.completed };
}
