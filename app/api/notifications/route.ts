import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { isDue } from "../../../lib/care";

export const dynamic = "force-dynamic";

/** Notifikasi terbaru + jumlah belum dibaca + jumlah perhiasan yang waktunya dirawat. */
export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [items, unread, jewelry] = await Promise.all([
    prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 25 }),
    prisma.notification.count({ where: { userId, readAt: null } }),
    prisma.jewelryItem.findMany({ where: { userId }, select: { intervalDays: true, lastCleanedAt: true, createdAt: true } }),
  ]);
  const now = Date.now();
  const due = jewelry.filter((j) => j.lastCleanedAt && isDue(j, now)).length;

  return NextResponse.json({
    unread,
    due,
    now,
    items: items.map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body, href: n.href, read: !!n.readAt, createdAt: n.createdAt.toISOString() })),
  });
}

/** Tandai dibaca: { all: true } atau { id }. */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { all?: boolean; id?: string };
  if (body.all) await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  else if (typeof body.id === "string") await prisma.notification.updateMany({ where: { userId, id: body.id, readAt: null }, data: { readAt: new Date() } });
  return NextResponse.json({ ok: true });
}
