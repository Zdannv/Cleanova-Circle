import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { userBadges } from "../../../lib/badges";
import LemariClient from "./LemariClient";
import type { ItemDTO } from "./actions";

export const metadata: Metadata = { title: "Lemari Perhiasan · Cleanova Circle" };

export default async function LemariPage({ searchParams }: { searchParams: Promise<{ baru?: string }> }) {
  const { baru } = await searchParams;
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = session.user.id as string;

  const [items, user, refill] = await Promise.all([
    prisma.jewelryItem.findMany({
      where: { userId },
      include: { _count: { select: { CareLog: true } }, CareLog: { orderBy: { cleanedAt: "desc" }, take: 6, select: { cleanedAt: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { email: true } }),
    prisma.product.findFirst({
      where: { isActive: true, stock: { gt: 0 }, category: "Pembersih" },
      orderBy: { soldCount: "desc" },
      select: { name: true, slug: true, imageUrl: true, price: true },
    }),
  ]);

  const dto: ItemDTO[] = items.map((it) => ({
    id: it.id,
    name: it.name,
    type: it.type,
    photoUrl: it.photoUrl,
    intervalDays: it.intervalDays,
    lastCleanedAt: it.lastCleanedAt?.toISOString() ?? null,
    remindersOn: it.remindersOn,
    notes: it.notes,
    createdAt: it.createdAt.toISOString(),
    cleanCount: it._count.CareLog,
    history: it.CareLog.map((l) => l.cleanedAt.toISOString()),
  }));

  // eslint-disable-next-line react-hooks/purity -- dihitung sekali per request di server
  const now = Date.now();
  const firstName = (session.user.name || "kamu").split(" ")[0];
  const badges = await userBadges(userId);
  return <LemariClient initialItems={dto} email={user?.email ?? null} refill={refill} now={now} ownerName={firstName} openNew={baru === "1"} badges={badges} />;
}
