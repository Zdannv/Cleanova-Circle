import { NextRequest, NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { sendMail } from "../../../../lib/mail";
import { careReminderEmail, siteUrl, unsubscribeToken, type ReminderItem } from "../../../../lib/care-mail";

const DAY = 24 * 60 * 60 * 1000;
/** Batas email per eksekusi — Gmail SMTP membatasi ±500 email/hari. */
const MAX_USERS_PER_RUN = 150;

/**
 * Dijalankan Vercel Cron setiap pagi. Mengirim satu email per member berisi perhiasan
 * yang jadwal bersihnya sudah tiba. Tiap perhiasan hanya diingatkan sekali per siklus
 * (lastRemindedAt di-reset saat member menandai "sudah dibersihkan").
 */
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = Date.now();
  const items = await prisma.jewelryItem.findMany({
    where: { remindersOn: true, lastCleanedAt: { not: null }, User: { email: { not: null } } },
    select: {
      id: true,
      name: true,
      type: true,
      intervalDays: true,
      lastCleanedAt: true,
      lastRemindedAt: true,
      User: { select: { id: true, name: true, email: true } },
    },
  });

  const byUser = new Map<string, { user: { id: string; name: string; email: string }; items: (ReminderItem & { id: string })[] }>();
  for (const it of items) {
    const dueAt = it.lastCleanedAt!.getTime() + it.intervalDays * DAY;
    if (dueAt > now) continue;
    if (it.lastRemindedAt && it.lastRemindedAt.getTime() >= dueAt) continue;
    const u = it.User;
    if (!u.email) continue;
    const entry = byUser.get(u.id) ?? { user: { id: u.id, name: u.name, email: u.email }, items: [] };
    entry.items.push({ id: it.id, name: it.name, type: it.type, daysLate: Math.floor((now - dueAt) / DAY) });
    byUser.set(u.id, entry);
  }

  const refillProduct = await prisma.product.findFirst({
    where: { isActive: true, stock: { gt: 0 }, category: "Pembersih" },
    orderBy: { soldCount: "desc" },
    select: { name: true, slug: true },
  });
  const refill = refillProduct ? { name: refillProduct.name, url: `${siteUrl()}/shop/tambah/${refillProduct.slug}` } : null;

  let sent = 0;
  let failed = 0;
  for (const { user, items: due } of [...byUser.values()].slice(0, MAX_USERS_PER_RUN)) {
    const unsubscribeUrl = `${siteUrl()}/pengingat/berhenti?u=${encodeURIComponent(user.id)}&t=${unsubscribeToken(user.id)}`;
    const { subject, html } = careReminderEmail({ name: user.name, items: due.sort((a, b) => b.daysLate - a.daysLate), unsubscribeUrl, refill });
    const res = await sendMail(user.email, subject, html, {
      fromName: "Cleanova Circle",
      headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` },
    });
    if (res.success) {
      sent++;
      await prisma.jewelryItem.updateMany({ where: { id: { in: due.map((d) => d.id) } }, data: { lastRemindedAt: new Date() } });
    } else failed++;
  }

  return NextResponse.json({ success: true, candidates: byUser.size, sent, failed });
}
