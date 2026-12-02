import prisma from "./prisma";
import { sendPaymentReminderEmail } from "./mail";
import { notify } from "./notify";
import { formatDateTimeID, orderNumber, paymentDeadline } from "./order-status";
import { syncOrderPaymentStatus } from "./orders";

const HOUR = 60 * 60 * 1000;
/** Jangan mengingatkan pembeli yang mungkin masih di tengah proses bayar. */
const MIN_AGE_MS = HOUR;
/** Sisa waktu bayar minimal saat email dikirim. */
const MIN_LEFT_MS = 2 * HOUR;
const MAX_PER_RUN = 100;

/** Rentang `createdAt` pesanan yang layak diingatkan pada waktu `now`. */
export function reminderWindow(now: Date): { after: Date; before: Date } {
  const payWindow = paymentDeadline(now).getTime() - now.getTime();
  return { after: new Date(now.getTime() - payWindow + MIN_LEFT_MS), before: new Date(now.getTime() - MIN_AGE_MS) };
}

/**
 * Kirim satu email pengingat per pesanan yang belum dibayar. Dipanggil dua cron harian (±07.00 & ±19.00 WIB),
 * sehingga setiap pesanan kebagian sekali sebelum batas bayarnya lewat.
 */
export async function sendPaymentReminders(): Promise<{ candidates: number; sent: number; failed: number }> {
  const { after, before } = reminderWindow(new Date());
  const orders = await prisma.order.findMany({
    where: { status: "PENDING", paymentRemindedAt: null, paymentUrl: { not: null }, shippingEmail: { not: null }, createdAt: { gt: after, lt: before } },
    include: { OrderItem: { select: { name: true, quantity: true } } },
    orderBy: { createdAt: "asc" },
    take: MAX_PER_RUN,
  });

  let sent = 0;
  let failed = 0;
  for (const o of orders) {
    // Jangan menagih yang sebenarnya sudah bayar tapi notifikasi Midtrans-nya terlambat.
    const sync = await syncOrderPaymentStatus(o.id);
    if (sync.status !== "PENDING" || sync.reason === "amount mismatch") continue;

    const claim = await prisma.order.updateMany({ where: { id: o.id, status: "PENDING", paymentRemindedAt: null }, data: { paymentRemindedAt: new Date() } });
    if (claim.count === 0) continue;

    const deadlineText = formatDateTimeID(paymentDeadline(o.createdAt));
    const res = await sendPaymentReminderEmail(o.shippingEmail!, {
      orderId: o.id,
      customerName: o.shippingName,
      totalAmount: o.totalAmount,
      deadlineText,
      items: o.OrderItem,
    });
    if (!res.success) {
      // Lepas klaim supaya cron berikutnya mencoba lagi.
      await prisma.order.update({ where: { id: o.id }, data: { paymentRemindedAt: null } });
      failed++;
      continue;
    }
    sent++;
    await notify(o.userId, {
      type: "order",
      title: `Pesanan #${orderNumber(o.id)} menunggu pembayaran`,
      body: `Bayar sebelum ${deadlineText}, setelah itu pesanan batal otomatis.`,
      href: `/shop/pesanan/${o.id}`,
    });
  }
  return { candidates: orders.length, sent, failed };
}
