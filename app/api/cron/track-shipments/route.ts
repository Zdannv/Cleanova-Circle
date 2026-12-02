import { NextRequest, NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { rejectUnlessCron } from "../../../../lib/cron";
import { reportError } from "../../../../lib/error-report";
import { refreshTracking } from "../../../../lib/tracking";

const DAY = 24 * 60 * 60 * 1000;
/** Batas cek per eksekusi (tiap cek ±Rp10 dan bisa makan beberapa detik). */
const MAX_PER_RUN = 100;

/**
 * Cron harian: perbarui perjalanan paket yang sedang dikirim, dan tandai selesai begitu diterima.
 * Paket yang dikirim lebih dari 30 hari lalu dilewati — biasanya resinya bermasalah, perlu dicek manual.
 */
export async function GET(req: NextRequest) {
  const denied = rejectUnlessCron(req);
  if (denied) return denied;

  try {
    const orders = await prisma.order.findMany({
      where: { status: "SHIPPED", trackingNumber: { not: null }, shippedAt: { gt: new Date(Date.now() - 30 * DAY) } },
      orderBy: { trackingCheckedAt: { sort: "asc", nulls: "first" } },
      select: { id: true },
      take: MAX_PER_RUN,
    });

    let checked = 0;
    let completed = 0;
    let failed = 0;
    for (const { id } of orders) {
      const r = await refreshTracking(id, 6 * 60 * 60 * 1000);
      if (r.checked) checked++;
      if (r.completed) completed++;
      if (r.checked && r.error) failed++;
    }
    return NextResponse.json({ success: true, candidates: orders.length, checked, completed, failed });
  } catch (error) {
    await reportError("Cron pelacakan paket gagal", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
