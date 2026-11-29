import prisma from "../../../lib/prisma";
import VideosManager from "./VideosManager";

export const dynamic = "force-dynamic";

export default async function AdminVideosPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: openNew } = await searchParams;
  const [videos, categories, likes, comments] = await Promise.all([
    prisma.video.findMany({ orderBy: { createdAt: "desc" }, include: { Category: true } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { videos: true } } } }),
    prisma.like.groupBy({ by: ["videoId"], _count: { videoId: true } }),
    prisma.comment.groupBy({ by: ["videoId"], _count: { videoId: true } }),
  ]);
  const likeMap = Object.fromEntries(likes.map((l) => [l.videoId, l._count.videoId]));
  const commentMap = Object.fromEntries(comments.map((c) => [c.videoId, c._count.videoId]));

  return (
    <VideosManager
      openNew={openNew === "1"}
      categories={categories.map((c) => ({ id: c.id, name: c.name, count: c._count.videos }))}
      videos={videos.map((v) => ({
        id: v.id,
        title: v.title,
        description: v.description,
        url: v.url,
        categoryId: v.categoryId,
        categoryName: v.Category?.name ?? null,
        toolsNeeded: v.toolsNeeded,
        isFeatured: v.isFeatured,
        thumbnailUrl: v.thumbnailUrl,
        durationSeconds: v.durationSeconds,
        isVertical: v.isVertical,
        createdAt: v.createdAt.toISOString(),
        likes: likeMap[v.id] ?? 0,
        comments: commentMap[v.id] ?? 0,
      }))}
    />
  );
}
