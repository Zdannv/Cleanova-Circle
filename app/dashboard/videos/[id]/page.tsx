import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../api/auth/[...nextauth]/route";
import prisma from "../../../../lib/prisma";
import { redirect } from "next/navigation";
import VideoPlayerClient from "./VideoPlayerClient";
import { EmptyState } from "../../components/ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const row = await prisma.video.findUnique({ where: { id }, select: { title: true } });
  return { title: `${row?.title ?? "Video"} · Cleanova Circle`, robots: { index: false } };
}

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = session.user.id as string;

  const { id } = await params;

  const [video, notes, progress, bookmark, comments, likeCount, userLike] = await Promise.all([
    prisma.video.findUnique({ where: { id }, include: { Category: true } }),
    prisma.note.findMany({ where: { videoId: id, userId }, orderBy: { createdAt: "desc" } }),
    prisma.progress.findFirst({ where: { videoId: id, userId } }),
    prisma.bookmark.findFirst({ where: { videoId: id, userId } }),
    prisma.comment.findMany({
      where: { videoId: id },
      include: { User: { select: { name: true, avatar: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.like.count({ where: { videoId: id } }),
    prisma.like.findUnique({ where: { userId_videoId: { userId, videoId: id } } }),
  ]);

  if (!video) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <EmptyState
          title="Video tidak ditemukan"
          text="Video yang kamu cari mungkin sudah dipindahkan atau dihapus."
          href="/dashboard/videos"
          cta="Kembali ke pustaka video"
        />
      </div>
    );
  }

  // Video lain: kategori yang sama dulu, lalu yang terbaru.
  const others = await prisma.video.findMany({
    where: { id: { not: id } },
    orderBy: { createdAt: "desc" },
    include: { Category: true },
    take: 24,
  });
  const related = [...others.filter((v) => v.categoryId && v.categoryId === video.categoryId), ...others.filter((v) => v.categoryId !== video.categoryId)]
    .slice(0, 8)
    .map((v) => ({
      id: v.id,
      title: v.title,
      url: v.url,
      thumbnailUrl: v.thumbnailUrl,
      isVertical: v.isVertical,
      durationSeconds: v.durationSeconds,
      categoryName: v.Category?.name,
    }));

  return (
    <VideoPlayerClient
      video={video}
      related={related}
      initialNotes={notes}
      initialProgress={progress?.isCompleted || false}
      initialWatchedSeconds={progress?.watchedSeconds || 0}
      userId={userId}
      isBookmarked={!!bookmark}
      initialComments={comments}
      initialLikeCount={likeCount}
      isLiked={!!userLike}
      isAdmin={session.user.role === "ADMIN"}
    />
  );
}
