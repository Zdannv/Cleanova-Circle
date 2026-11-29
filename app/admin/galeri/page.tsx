import prisma from "../../../lib/prisma";
import GaleriModeration, { type ModPost } from "./GaleriModeration";

export const dynamic = "force-dynamic";

export default async function AdminGaleriPage() {
  const posts = await prisma.glowPost.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { User: { select: { name: true, email: true, phone: true } }, _count: { select: { Reactions: true } } },
  });

  const dto: ModPost[] = posts.map((p) => ({
    id: p.id,
    beforeUrl: p.beforeUrl,
    afterUrl: p.afterUrl,
    caption: p.caption,
    jewelryType: p.jewelryType,
    allowRepost: p.allowRepost,
    status: p.status,
    rejectReason: p.rejectReason,
    isFeatured: p.isFeatured,
    createdAt: p.createdAt.toISOString(),
    author: p.User.name,
    contact: p.User.email || p.User.phone || "",
    reactions: p._count.Reactions,
  }));

  return <GaleriModeration posts={dto} />;
}
