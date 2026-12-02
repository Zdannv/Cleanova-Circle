import { NextRequest, NextResponse } from "next/server";
import { rejectUnlessCron } from "../../../../lib/cron";
import { reportError } from "../../../../lib/error-report";
import { sendPaymentReminders } from "../../../../lib/payment-reminders";

/** Cron sore: pengingat bayar untuk pesanan yang dibuat siang hari (pengingat pagi ikut cron cancel-unpaid). */
export async function GET(req: NextRequest) {
  const denied = rejectUnlessCron(req);
  if (denied) return denied;
  try {
    return NextResponse.json({ success: true, ...(await sendPaymentReminders()) });
  } catch (error) {
    await reportError("Cron pengingat bayar gagal", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
