import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import prisma from "../../lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import HeroCarouselClient, { type SpotlightItem } from "./HeroCarouselClient";
import VideoCard, { type CardVideo } from "./components/VideoCard";
import { ArticleCard, EmptyState, Rail, SectionHeader } from "./components/ui";
import { getVideoThumbnail, isFileVideo, isVerticalVideo } from "../../lib/video";
import { stripMarkdown } from "../../lib/utils";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = session.user.id as string;

  const [videos, progressRecords, articles, categories, bookmarkCount, likeGroups] = await Promise.all([
    prisma.video.findMany({ orderBy: { createdAt: "desc" }, include: { Category: true } }),
    prisma.progress.findMany({ where: { userId } }),
    prisma.article.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { videos: true } } } }),
    prisma.bookmark.count({ where: { userId } }),
    prisma.like.groupBy({ by: ["videoId"], _count: { videoId: true }, orderBy: { _count: { videoId: "desc" } }, take: 10 }),
  ]);

  const toCard = (v: (typeof videos)[number]): CardVideo => ({
    id: v.id,
    title: v.title,
    url: v.url,
    thumbnailUrl: v.thumbnailUrl,
    isVertical: v.isVertical,
    durationSeconds: v.durationSeconds,
    categoryName: v.Category?.name,
  });

  const progressMap = new Map(progressRecords.map((p) => [p.videoId, p]));
  const likeMap = new Map(likeGroups.map((g) => [g.videoId, g._count.videoId]));

  // Spotlight: konten yang ditandai "unggulan" oleh admin (video dulu, lalu artikel).
  const featuredVideos = videos.filter((v) => v.isFeatured);
  const featuredArticles = articles.filter((a) => a.isFeatured);
  const toVideoSpot = (v: (typeof videos)[number]): SpotlightItem => ({
    type: "video",
    href: `/dashboard/videos/${v.id}`,
    title: v.title,
    tag: v.Category?.name || "Video",
    description: v.description,
    image: getVideoThumbnail(v, "max"),
    videoSrc: isFileVideo(v.url) ? v.url : null,
    vertical: isVerticalVideo(v),
  });
  const toArticleSpot = (a: (typeof articles)[number]): SpotlightItem => ({
    type: "article",
    href: `/dashboard/articles/${a.slug}`,
    title: a.title,
    tag: a.tag,
    description: a.excerpt || stripMarkdown(a.content).slice(0, 160),
    image: a.coverImage,
  });
  let spotlight: SpotlightItem[] = [...featuredVideos.map(toVideoSpot), ...featuredArticles.map(toArticleSpot)];
  if (spotlight.length === 0) {
    spotlight = [...videos.slice(0, 2).map(toVideoSpot), ...articles.slice(0, 2).map(toArticleSpot)];
  }

  const continueWatching = progressRecords
    .filter((p) => p.watchedSeconds > 0 && !p.isCompleted)
    .sort((a, b) => b.watchedSeconds - a.watchedSeconds)
    .map((p) => videos.find((v) => v.id === p.videoId))
    .filter((v): v is (typeof videos)[number] => !!v)
    .slice(0, 10);

  const verticalVideos = videos.filter((v) => isVerticalVideo(v)).slice(0, 12);
  const landscapeVideos = videos.filter((v) => !isVerticalVideo(v)).slice(0, 9);
  const popular = videos
    .filter((v) => likeMap.has(v.id))
    .sort((a, b) => (likeMap.get(b.id) ?? 0) - (likeMap.get(a.id) ?? 0));
  const completedCount = progressRecords.filter((p) => p.isCompleted).length;
  const latestArticles = articles.slice(0, 3).map((a) => ({ ...a, excerpt: a.excerpt || stripMarkdown(a.content).slice(0, 140) }));

  const firstName = (session.user.name || "Member").split(" ")[0];
  const stats = [
    { label: "Video selesai", value: completedCount },
    { label: "Sedang ditonton", value: continueWatching.length },
    { label: "Tersimpan", value: bookmarkCount },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-12 sm:space-y-14">
      {/* Sapaan */}
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow text-amber-700 dark:text-amber-300">Cleanova Circle</p>
          <h1 className="display mt-3 text-4xl sm:text-5xl text-ink dark:text-white">
            Halo, <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">{firstName}.</span>
          </h1>
          <p className="mt-3 max-w-xl text-stone-500 dark:text-stone-400">Mau merawat perhiasan apa hari ini? Pilih video, ikuti langkahnya, dan lihat kilaunya kembali.</p>
        </div>
        <dl className="grid grid-cols-3 gap-2 sm:gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-stone-200/80 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900 sm:min-w-[130px]">
              <dt className="text-[11px] font-medium text-stone-500 dark:text-stone-400">{s.label}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight">{s.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      {spotlight.length > 0 ? (
        <HeroCarouselClient items={spotlight} />
      ) : (
        <EmptyState title="Konten segera hadir" text="Tim Cleanova sedang menyiapkan video dan artikel perawatan perhiasan untuk kamu." />
      )}

      {/* Kategori */}
      {categories.some((c) => c._count.videos > 0) && (
        <nav aria-label="Kategori video" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0">
          <ul className="flex w-max gap-2 md:w-auto md:flex-wrap">
            <li>
              <Link href="/dashboard/videos" className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-ink">
                Semua video <span className="text-white/60 dark:text-ink/50">{videos.length}</span>
              </Link>
            </li>
            {categories
              .filter((c) => c._count.videos > 0)
              .map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/videos?category=${c.id}`}
                    className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:border-ink transition-colors dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                  >
                    {c.name} <span className="text-stone-400">{c._count.videos}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      )}

      {continueWatching.length > 0 && (
        <section>
          <SectionHeader title="Lanjutkan menonton" />
          <Rail>
            {continueWatching.map((v) => (
              <div key={v.id} className={`snap-start ${isVerticalVideo(v) ? "w-[150px] sm:w-[180px]" : "w-[280px] sm:w-[320px]"}`}>
                <VideoCard video={toCard(v)} progress={progressMap.get(v.id)} />
              </div>
            ))}
          </Rail>
        </section>
      )}

      {verticalVideos.length > 0 && (
        <section>
          <SectionHeader title="Reels Cleanova" href="/dashboard/videos" />
          <Rail>
            {verticalVideos.map((v) => (
              <div key={v.id} className="w-[44vw] max-w-[200px] snap-start sm:w-[190px]">
                <VideoCard video={toCard(v)} progress={progressMap.get(v.id)} />
              </div>
            ))}
          </Rail>
        </section>
      )}

      {landscapeVideos.length > 0 && (
        <section>
          <SectionHeader title="Video panduan" href="/dashboard/videos" />
          <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {landscapeVideos.map((v) => (
              <VideoCard key={v.id} video={toCard(v)} progress={progressMap.get(v.id)} />
            ))}
          </div>
        </section>
      )}

      {popular.length > 0 && (
        <section>
          <SectionHeader title="Paling disukai" />
          <Rail>
            {popular.map((v) => (
              <div key={v.id} className={`snap-start ${isVerticalVideo(v) ? "w-[44vw] max-w-[200px] sm:w-[190px]" : "w-[280px] sm:w-[320px]"}`}>
                <VideoCard video={toCard(v)} progress={progressMap.get(v.id)} likeCount={likeMap.get(v.id)} />
              </div>
            ))}
          </Rail>
        </section>
      )}

      {latestArticles.length > 0 && (
        <section>
          <SectionHeader title="Bacaan terbaru" href="/dashboard/articles" />
          <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {latestArticles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}

      {videos.length === 0 && articles.length === 0 && (
        <EmptyState title="Belum ada konten" text="Video dan artikel akan muncul di sini begitu dipublikasikan admin." />
      )}
    </div>
  );
}
