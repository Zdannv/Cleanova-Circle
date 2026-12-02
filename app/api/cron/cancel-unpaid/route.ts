import { NextRequest, NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { cancelUnpaidOrder, syncOrderPaymentStatus } from "../../../../lib/orders";
import { reportError } from "../../../../lib/error-report";
import { rejectUnlessCron } from "../../../../lib/cron";
import { sendPaymentReminders } from "../../../../lib/payment-reminders";

/**
 * Cron harian: batalkan pesanan yang belum dibayar > 24 jam.
 *
 * Stok TIDAK dikembalikan di sini — stok baru dikurangi saat pembayaran lunas,
 * jadi pesanan PENDING memang belum pernah memotong stok.
 * Sebelum membatalkan, status dicek ulang ke Midtrans supaya pembayaran yang
 * notifikasinya terlewat tidak ikut terbatalkan.
 *
 * Sekalian mengirim pengingat bayar pagi untuk pesanan yang masih bisa dibayar
 * (pengingat sore ada di /api/cron/payment-reminders).
 */
export async function GET(req: NextRequest) {
  const denied = rejectUnlessCron(req);
  if (denied) return denied;

  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const unpaid = await prisma.order.findMany({
      where: { status: "PENDING", createdAt: { lt: cutoff } },
      select: { id: true, userId: true },
      take: 200,
    });

    let paidLate = 0;
    let cancelled = 0;
    for (const { id, userId } of unpaid) {
      const sync = await syncOrderPaymentStatus(id);
      if (sync.status === "PACKED") paidLate++;
      // "expire" dari Midtrans sudah membatalkan pesanan di dalam sync; sisanya dibatalkan di sini.
      else if (sync.status === "CANCELLED" ? sync.changed : sync.status === "PENDING" && (await cancelUnpaidOrder(id, userId))) cancelled++;
    }

    const reminders = await sendPaymentReminders();

    return NextResponse.json({ success: true, checked: unpaid.length, cancelled, paidLate, reminders });
  } catch (error) {
    await reportError("Cron pembatalan pesanan gagal", error);
    return NextResponse.json({ success: false, error: "Terjadi kesalahan server saat memproses pembatalan otomatis." }, { status: 500 });
  }
}
