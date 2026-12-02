import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { clampPage } from "../../../lib/admin-orders";
import type { Prisma } from "../../../generated/prisma/client";
import MembersManager from "./MembersManager";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

/** Awal bulan ini menurut WIB (server Vercel berjalan di UTC). */
function startOfMonthWIB(now = new Date()) {
  const [y, m] = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(now).split("-");
  return new Date(`${y}-${m}-01T00:00:00+07:00`);
}

export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; hal?: string }> }) {
  const [session, { q = "", role: rawRole, hal }] = await Promise.all([getServerSession(authOptions), searchParams]);
  const role = rawRole === "ADMIN" || rawRole === "USER" ? rawRole : null;
  const text = q.trim().slice(0, 100);
  const contains = { contains: text, mode: "insensitive" as const };
  const where: Prisma.UserWhereInput = {
    ...(role ? { role } : {}),
    ...(text ? { OR: [{ name: contains }, { email: contains }, { phone: contains }] } : {}),
  };

  const [total, all, admins, subscribers, thisMonth] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.count(),
    prisma.user.count({ where: { role: "ADMIN" } }),
    prisma.user.count({ where: { acceptsMarketing: true, email: { not: null } } }),
    prisma.user.count({ where: { createdAt: { gte: startOfMonthWIB() } } }),
  ]);
  const page = clampPage(hal, total, PAGE_SIZE);

  const users = await prisma.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
      phone: true,
      role: true,
      avatar: true,
      acceptsMarketing: true,
      createdAt: true,
      _count: { select: { Progress: true, Comment: true, Order: true } },
    },
  });

  return (
    <MembersManager
      currentUserId={session?.user?.id ?? ""}
      stats={{ all, admins, subscribers, thisMonth }}
      query={q}
      role={role ?? ""}
      page={page}
      pageSize={PAGE_SIZE}
      total={total}
      users={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        emailVerified: !!u.emailVerifiedAt,
        phone: u.phone,
        role: u.role,
        avatar: u.avatar,
        acceptsMarketing: u.acceptsMarketing,
        createdAt: u.createdAt.toISOString(),
        watched: u._count.Progress,
        comments: u._count.Comment,
        orders: u._count.Order,
      }))}
    />
  );
}
