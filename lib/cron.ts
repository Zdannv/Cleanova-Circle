import { NextResponse, type NextRequest } from "next/server";

/** Cron Vercel mengirim `Authorization: Bearer CRON_SECRET`. Mengembalikan respons penolakan, atau null bila sah. */
export function rejectUnlessCron(req: NextRequest): NextResponse | null {
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return null;
}
