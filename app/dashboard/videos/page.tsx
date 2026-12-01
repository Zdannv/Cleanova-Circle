import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import VideoCard, { type CardVideo } from "../components/VideoCard";
import { EmptyState, PageHeader } from "../components/ui";
import { isVerticalVideo } from "../../../lib/video";

export const metadata: Metadata = { title: "Video panduan · Cleanova Circle", robots: { index: false } };

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const { category, q } = await searchParams;
  const query = (q || "").trim();

  const [categories, videos, progressRecords] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { videos: true } } } }),
    prisma.video.findMany({
      where: {
        ...(category ? { categoryId: category } : {}),
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" as const } },
                { description: { contains: query, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: { Category: true },
    }),
    prisma.progress.findMany({ where: { userId: session.user.id as string } }),
  ]);

  const progressMap = new Map(progressRecords.map((p) => [p.videoId, p]));
  const toCard = (v: (typeof videos)[number]): CardVideo => ({
    id: v.id,
    title: v.title,
    url: v.url,
    thumbnailUrl: v.thumbnailUrl,
    isVertical: v.isVertical,
    durationSeconds: v.durationSeconds,
    categoryName: v.Category?.name,
  });

  const vertical = videos.filter((v) => isVerticalVideo(v));
  const landscape = videos.filter((v) => !isVerticalVideo(v));
  const visibleCategories = categories.filter((c) => c._count.videos > 0 || c.id === category);
  const activeName = categories.find((c) => c.id === category)?.name;

  const chip = (active: boolean) =>
    `inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      active
        ? "bg-ink text-white dark:bg-white dark:text-ink"
        : "border border-stone-200 bg-white text-stone-700 hover:border-ink dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
    }`;
  const withQuery = (cat?: string) => {
    const params = new URLSearchParams();
    if (cat) params.set("category", cat);
    if (query) params.set("q", query);
    const s = params.toString();
    return s ? `/dashboard/videos?${s}` : "/dashboard/videos";
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <PageHeader
        eyebrow="Pustaka"
        title="Video"
        accent="perawatan."
        description={`${videos.length} video${activeName ? ` di ${activeName}` : ""}${query ? ` untuk “${query}”` : ""}. Tonton, simpan, dan catat langkah pentingnya.`}
      >
        <form action="/dashboard/videos" role="search" className="w-full sm:w-80">
          {category && <input type="hidden" name="category" value={category} />}
          <label className="relative block">
            <span className="sr-only">Cari video</span>
            <svg className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Cari judul atau topik…"
              className="w-full rounded-full border border-stone-200 bg-white py-3 pl-11 pr-4 text-sm placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60 dark:border-stone-700 dark:bg-stone-900"
            />
          </label>
        </form>
      </PageHeader>

      <nav aria-label="Kategori" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0">
        <ul className="flex w-max gap-2 md:w-auto md:flex-wrap">
          <li>
            <Link href={withQuery()} className={chip(!category)}>
              Semua
            </Link>
          </li>
          {visibleCategories.map((c) => (
            <li key={c.id}>
              <Link href={withQuery(c.id)} className={chip(category === c.id)}>
                {c.name}
                <span className={category === c.id ? "text-white/60 dark:text-ink/50" : "text-stone-400"}>{c._count.videos}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {videos.length === 0 ? (
        <EmptyState
          title={query ? "Video tidak ditemukan" : "Belum ada video di sini"}
          text={query ? "Coba kata kunci lain, misalnya “perak”, “jam”, atau “mutiara”." : "Tim kami sedang menyiapkan materi terbaru untuk kamu."}
          href="/dashboard/videos"
          cta="Lihat semua video"
        />
      ) : (
        <>
          {vertical.length > 0 && (
            <section>
              {landscape.length > 0 && <h2 className="mb-4 text-xl font-semibold tracking-tight">Video pendek</h2>}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                {vertical.map((v) => (
                  <VideoCard key={v.id} video={toCard(v)} progress={progressMap.get(v.id)} />
                ))}
              </div>
            </section>
          )}
          {landscape.length > 0 && (
            <section>
              {vertical.length > 0 && <h2 className="mb-4 text-xl font-semibold tracking-tight">Video panduan</h2>}
              <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {landscape.map((v) => (
                  <VideoCard key={v.id} video={toCard(v)} progress={progressMap.get(v.id)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
