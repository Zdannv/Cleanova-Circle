import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import GaleriClient, { type GlowPostDTO, type MyPostDTO } from "./GaleriClient";

export const metadata: Metadata = { title: "Galeri Kilau · Cleanova Circle" };

export default async function GaleriPage({ searchParams }: { searchParams: Promise<{ unggah?: string }> }) {
  const { unggah } = await searchParams;
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = session.user.id as string;

  const [posts, mine] = await Promise.all([
    prisma.glowPost.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 90,
      include: {
        User: { select: { name: true, avatar: true, role: true } },
        _count: { select: { Reactions: true } },
        Reactions: { where: { userId }, select: { id: true } },
      },
    }),
    prisma.glowPost.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  const dto: GlowPostDTO[] = posts.map((p) => ({
    id: p.id,
    beforeUrl: p.beforeUrl,
    afterUrl: p.afterUrl,
    caption: p.caption,
    jewelryType: p.jewelryType,
    isFeatured: p.isFeatured,
    createdAt: p.createdAt.toISOString(),
    author: p.User.role === "ADMIN" ? "Tim Cleanova" : p.User.name,
    avatar: p.User.avatar,
    isTeam: p.User.role === "ADMIN",
    reactions: p._count.Reactions,
    reacted: p.Reactions.length > 0,
    isMine: p.userId === userId,
  }));
  const myPosts: MyPostDTO[] = mine.map((p) => ({
    id: p.id,
    afterUrl: p.afterUrl,
    caption: p.caption,
    status: p.status,
    rejectReason: p.rejectReason,
    createdAt: p.createdAt.toISOString(),
  }));

  // eslint-disable-next-line react-hooks/purity -- dihitung sekali per request di server
  const now = Date.now();
  return <GaleriClient posts={dto} myPosts={myPosts} now={now} openUpload={unggah === "1"} />;
}
