import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import VideoCard, { type CardVideo } from "../components/VideoCard";
import { EmptyState } from "../components/ui";
import Image from "next/image";
import { formatDuration, getVideoThumbnail, isVerticalVideo } from "../../../lib/video";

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

  const completed = progressRecords.filter((p) => p.isCompleted).length;
  const totalMinutes = Math.round(videos.reduce((sum, v) => sum + (v.durationSeconds ?? 0), 0) / 60);
  // Sorotan: lanjutkan yang belum selesai, kalau tidak ada pakai video unggulan / terbaru.
  const resume = videos.find((v) => {
    const p = progressMap.get(v.id);
    return p && !p.isCompleted && p.watchedSeconds > 5;
  });
  const spotlight = resume ?? videos.find((v) => v.isFeatured) ?? videos[0];
  const spotlightProgress = spotlight ? progressMap.get(spotlight.id) : undefined;
  const spotlightPercent =
    spotlight && spotlightProgress && spotlight.durationSeconds ? Math.min(100, Math.round((spotlightProgress.watchedSeconds / spotlight.durationSeconds) * 100)) : null;
  const spotlightThumb = spotlight ? getVideoThumbnail(spotlight, "hq") : null;

  const chip = (active: boolean) =>
    `inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
      active ? "bg-plum text-white shadow-[0_8px_16px_-10px_rgba(74,42,122,0.9)]" : "border border-stone-200 bg-white text-stone-700 hover:border-plum/40"
    }`;
  const withQuery = (cat?: string) => {
    const params = new URLSearchParams();
    if (cat) params.set("category", cat);
    if (query) params.set("q", query);
    const s = params.toString();
    return s ? `/dashboard/videos?${s}` : "/dashboard/videos";
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 sm:space-y-10">
      {/* Bioskop: judul, statistik, pencarian, dan sorotan */}
      <section
        aria-labelledby="video-title"
        className="relative overflow-hidden rounded-[2rem] p-5 text-white sm:p-8 lg:p-10"
        style={{ background: "radial-gradient(70% 90% at 85% 10%, rgba(201,198,238,0.22) 0%, transparent 60%), radial-gradient(120% 100% at 0% 100%, #3d2470 0%, #22113a 55%, #120824 100%)" }}
      >
        {/* Lampu sorot */}
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-[18%] h-72 w-40 rotate-[24deg] bg-gradient-to-b from-white/15 to-transparent blur-2xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="eyebrow text-[#e9cf8f]">Bioskop Kilau</p>
            <h1 id="video-title" className="display mt-3 text-4xl sm:text-5xl">
              Video <span className="font-serif font-normal italic tracking-tight text-lavender">perawatan.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
              {videos.length} video{activeName ? ` di ${activeName}` : ""}
              {query ? ` untuk “${query}”` : ""}. Tonton, simpan, dan catat langkah pentingnya.
            </p>

            <dl className="mt-6 grid grid-cols-3 gap-2">
              {[
                [String(videos.length), "video"],
                [String(completed), "selesai ditonton"],
                [totalMinutes ? `${totalMinutes}′` : "–", "total durasi"],
              ].map(([n, l]) => (
                <div key={l} className="rounded-2xl bg-white/[0.07] px-3 py-3 ring-1 ring-white/10">
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-serif text-2xl leading-none text-[#f3dc9f]">{n}</dd>
                  <dd className="mt-1 text-[11px] leading-tight text-white/60">{l}</dd>
                </div>
              ))}
            </dl>

            <form action="/dashboard/videos" role="search" className="mt-5">
              {category && <input type="hidden" name="category" value={category} />}
              <label className="relative block">
                <span className="sr-only">Cari video</span>
                <svg className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
                <input
                  type="search"
                  name="q"
                  defaultValue={query}
                  placeholder="Cari: perak, jam, mutiara…"
                  className="w-full rounded-full border border-white/15 bg-white/10 py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/45 focus:border-[#e9cf8f] focus:outline-none focus:ring-4 focus:ring-[#e9cf8f]/25"
                />
              </label>
            </form>
          </div>

          {spotlight && (
            <Link href={`/dashboard/videos/${spotlight.id}`} className="group block lg:col-span-7">
              <div className="relative aspect-video overflow-hidden rounded-[1.5rem] bg-black/40 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
                {spotlightThumb && (
                  <Image src={spotlightThumb} alt="" fill unoptimized priority sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                )}
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />
                <span aria-hidden="true" className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-plum shadow-2xl transition-transform duration-300 group-hover:scale-110">
                  <span className="absolute inset-0 animate-ping rounded-full bg-white/40 [animation-duration:2.4s]" />
                  <svg className="relative ml-1 h-6 w-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                </span>
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#f3dc9f] backdrop-blur-sm">
                    {resume ? "Lanjutkan menonton" : "Sorotan minggu ini"}
                  </p>
                  <h2 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug sm:text-2xl">{spotlight.title}</h2>
                  <p className="mt-1 text-xs text-white/65">
                    {[spotlight.Category?.name, formatDuration(spotlight.durationSeconds)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {spotlightPercent !== null && spotlightPercent > 0 && (
                  <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
                    <div className="h-full bg-[#e9cf8f]" style={{ width: `${spotlightPercent}%` }} />
                  </div>
                )}
              </div>
            </Link>
          )}
        </div>
      </section>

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
                <span className={category === c.id ? "text-white/60" : "text-stone-400"}>{c._count.videos}</span>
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
            <section aria-labelledby="video-pendek">
              <div className="mb-4 flex items-end justify-between gap-3">
                <h2 id="video-pendek" className="text-xl font-semibold tracking-tight sm:text-2xl">
                  Video <span className="font-serif font-normal italic text-plum">pendek</span>
                </h2>
                {landscape.length > 0 && <p className="text-xs text-stone-500">Geser untuk melihat semua →</p>}
              </div>
              {/* Pita film */}
              <div className="relative overflow-hidden rounded-[1.5rem] bg-[#1b0d30] py-5 shadow-[0_24px_40px_-28px_rgba(42,23,72,0.8)]">
                <span aria-hidden="true" className="absolute inset-x-0 top-1.5 h-2.5 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.22)_0_12px,transparent_12px_26px)]" />
                <span aria-hidden="true" className="absolute inset-x-0 bottom-1.5 h-2.5 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.22)_0_12px,transparent_12px_26px)]" />
                {/* Kalau semua video vertikal, tampilkan sebagai kisi supaya tidak ada yang tersembunyi. */}
                <ul
                  className={
                    landscape.length > 0
                      ? "flex snap-x gap-3 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:gap-4 sm:px-5 [&::-webkit-scrollbar]:hidden"
                      : "grid grid-cols-2 gap-3 px-4 py-3 sm:grid-cols-3 sm:gap-4 sm:px-5 lg:grid-cols-4 xl:grid-cols-5"
                  }
                >
                  {vertical.map((v) => (
                    <li key={v.id} className={landscape.length > 0 ? "w-[42vw] flex-shrink-0 snap-start sm:w-48 lg:w-52" : ""}>
                      <VideoCard video={toCard(v)} progress={progressMap.get(v.id)} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}
          {landscape.length > 0 && (
            <section aria-labelledby="video-panduan">
              <h2 id="video-panduan" className="mb-5 text-xl font-semibold tracking-tight sm:text-2xl">
                Video <span className="font-serif font-normal italic text-plum">panduan</span>
              </h2>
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
