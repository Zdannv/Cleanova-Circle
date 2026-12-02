import prisma from "./prisma";
import { fetchBiteshipTracking } from "./biteship";
import { sendOrderStatusEmail } from "./mail";
import { notify } from "./notify";
import { orderNumber } from "./order-status";
import { deliveredAt, parseTracking } from "./tracking-info";

const HOUR = 60 * 60 * 1000;
/** Jarak minimal antar-cek saat pembeli membuka halaman pesanan (tiap cek ke Biteship berbayar). */
export const PAGE_REFRESH_MS = 3 * HOUR;

/**
 * Tandai pesanan yang sedang dikirim sebagai selesai, lalu kabari pembeli (notifikasi & email).
 * Transisi bersyarat: aman bila admin, cron, dan halaman pembeli melakukannya bersamaan.
 */
export async function completeShippedOrder(orderId: string, at: Date = new Date()): Promise<boolean> {
  const res = await prisma.order.updateMany({ where: { id: orderId, status: "SHIPPED" }, data: { status: "COMPLETED", completedAt: at } });
  if (res.count === 0) return false;

  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { userId: true, shippingEmail: true, shippingName: true, trackingNumber: true, courier: true },
  });
  await notify(order.userId, {
    type: "review-request",
    title: `Pesanan #${orderNumber(orderId)} sudah sampai. Bagaimana produknya?`,
    body: "Tulis ulasan singkat — bantu member lain memilih.",
    href: `/shop/pesanan/${orderId}`,
  });
  if (order.shippingEmail) {
    await sendOrderStatusEmail(order.shippingEmail, "COMPLETED", {
      orderId,
      customerName: order.shippingName,
      trackingNumber: order.trackingNumber,
      courier: order.courier,
    });
  }
  return true;
}

export type TrackingRefresh = { checked: boolean; completed: boolean; error?: string };

/**
 * Perbarui riwayat paket dari Biteship bila data terakhir lebih tua dari `maxAgeMs`, dan selesaikan
 * pesanan otomatis begitu paket diterima. Best-effort: tidak pernah melempar error.
 */
export async function refreshTracking(orderId: string, maxAgeMs: number): Promise<TrackingRefresh> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true, createdAt: true, courier: true, trackingNumber: true, biteshipTrackingId: true },
    });
    if (!order || order.status !== "SHIPPED") return { checked: false, completed: false };
    const trackable = !!order.biteshipTrackingId || (!!order.trackingNumber && !!order.courier && order.courier !== "flat");
    if (!trackable) return { checked: false, completed: false, error: "Kurir pesanan ini tidak bisa dilacak otomatis." };

    // Klaim giliran cek lebih dulu, supaya dua halaman yang dibuka bersamaan tidak membayar dua kali.
    const now = new Date();
    const claim = await prisma.order.updateMany({
      where: { id: orderId, OR: [{ trackingCheckedAt: null }, { trackingCheckedAt: { lt: new Date(now.getTime() - maxAgeMs) } }] },
      data: { trackingCheckedAt: now },
    });
    if (claim.count === 0) return { checked: false, completed: false };

    const res = await fetchBiteshipTracking({ trackingId: order.biteshipTrackingId, waybill: order.trackingNumber, courier: order.courier });
    if (!res.success) {
      console.warn(`[tracking] ${orderId}: ${res.error}`);
      return { checked: true, completed: false, error: res.error };
    }
    const info = parseTracking(res.data);
    if (!info) return { checked: true, completed: false, error: "Jawaban Biteship tidak terbaca." };
    // Hanya simpan bila resinya belum diganti admin selagi kita menunggu Biteship.
    await prisma.order.updateMany({ where: { id: orderId, trackingNumber: order.trackingNumber }, data: { trackingInfo: info } });

    const arrived = deliveredAt(info, order.createdAt);
    return { checked: true, completed: arrived ? await completeShippedOrder(orderId, arrived) : false };
  } catch (err) {
    console.error(`[tracking] gagal memperbarui ${orderId}:`, err);
    return { checked: false, completed: false, error: "Gagal memperbarui pelacakan." };
  }
}
