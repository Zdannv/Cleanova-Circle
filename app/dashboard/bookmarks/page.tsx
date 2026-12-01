import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { redirect } from "next/navigation";
import VideoCard from "../components/VideoCard";
import { EmptyState, PageHeader } from "../components/ui";
import { isVerticalVideo } from "../../../lib/video";

export const metadata: Metadata = { title: "Tersimpan · Cleanova Circle", robots: { index: false } };

export default async function BookmarksPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = session.user.id as string;

  const [bookmarks, progressRecords] = await Promise.all([
    prisma.bookmark.findMany({
      where: { userId },
      include: { Video: { include: { Category: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.progress.findMany({ where: { userId } }),
  ]);
  const progressMap = new Map(progressRecords.map((p) => [p.videoId, p]));

  const videos = bookmarks.map((b) => b.Video);
  const vertical = videos.filter((v) => isVerticalVideo(v));
  const landscape = videos.filter((v) => !isVerticalVideo(v));
  const card = (v: (typeof videos)[number]) => ({
    id: v.id,
    title: v.title,
    url: v.url,
    thumbnailUrl: v.thumbnailUrl,
    isVertical: v.isVertical,
    durationSeconds: v.durationSeconds,
    categoryName: v.Category?.name,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <PageHeader eyebrow="Koleksi pribadi" title="Video" accent="tersimpan." description={`${videos.length} video yang kamu simpan untuk ditonton lagi.`} />

      {videos.length === 0 ? (
        <EmptyState
          title="Belum ada video tersimpan"
          text="Tekan tombol Simpan di halaman video untuk mengumpulkan tutorial favoritmu di sini."
          href="/dashboard/videos"
          cta="Jelajahi video"
        />
      ) : (
        <>
          {vertical.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {vertical.map((v) => (
                <VideoCard key={v.id} video={card(v)} progress={progressMap.get(v.id)} />
              ))}
            </div>
          )}
          {landscape.length > 0 && (
            <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {landscape.map((v) => (
                <VideoCard key={v.id} video={card(v)} progress={progressMap.get(v.id)} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
