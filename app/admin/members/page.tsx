import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import MembersManager from "./MembersManager";

export const dynamic = "force-dynamic";

export default async function AdminMembersPage() {
  const session = await getServerSession(authOptions);
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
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
      users={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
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
