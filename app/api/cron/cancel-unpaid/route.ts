import { NextRequest, NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { syncOrderPaymentStatus } from "../../../../lib/orders";
import { reportError } from "../../../../lib/error-report";

/**
 * Cron harian: batalkan pesanan yang belum dibayar > 24 jam.
 *
 * Stok TIDAK dikembalikan di sini — stok baru dikurangi saat pembayaran lunas,
 * jadi pesanan PENDING memang belum pernah memotong stok.
 * Sebelum membatalkan, status dicek ulang ke Midtrans supaya pembayaran yang
 * notifikasinya terlewat tidak ikut terbatalkan.
 */
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const unpaid = await prisma.order.findMany({
      where: { status: "PENDING", createdAt: { lt: cutoff } },
      select: { id: true },
      take: 200,
    });

    let paidLate = 0;
    const toCancel: string[] = [];
    for (const { id } of unpaid) {
      const sync = await syncOrderPaymentStatus(id);
      if (sync.status === "PACKED") paidLate++;
      else if (sync.status === "PENDING") toCancel.push(id);
    }

    const cancelled = toCancel.length
      ? (await prisma.order.updateMany({ where: { id: { in: toCancel }, status: "PENDING" }, data: { status: "CANCELLED" } })).count
      : 0;

    return NextResponse.json({ success: true, checked: unpaid.length, cancelled, paidLate });
  } catch (error) {
    await reportError("Cron pembatalan pesanan gagal", error);
    return NextResponse.json({ success: false, error: "Terjadi kesalahan server saat memproses pembatalan otomatis." }, { status: 500 });
  }
}
