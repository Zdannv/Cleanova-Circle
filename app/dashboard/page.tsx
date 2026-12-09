import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import prisma from "../../lib/prisma";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import HeroCarouselClient, { type SpotlightItem } from "./HeroCarouselClient";
import VideoCard, { type CardVideo } from "./components/VideoCard";
import VerifyEmailButton from "./components/VerifyEmailButton";
import VideoHub, { type HubGroup } from "./components/VideoHub";
import { ArticleCard, EmptyState, Rail, SectionHeader } from "./components/ui";
import { Swatch, typePhoto } from "./components/Swatch";
import { BoxShell, Compartment, EmptySlot, isDueState } from "./components/JewelryBox";
import { getVideoThumbnail, isFileVideo, isVerticalVideo } from "../../lib/video";
import { stripMarkdown } from "../../lib/utils";
import { CARE_MAP, CARE_PROFILES, careStatus, formatDateID, isJewelryType, matchVideos, statusText, type JewelryType } from "../../lib/care";
import { jakartaYearMonth } from "../../lib/zodiac";
import { LEMARI_CAPACITY } from "../../lib/lemari";
import { FEATURE_GRID, NAV } from "./components/nav-items";
import { GoldWidget, ZodiacWidget } from "./components/HomeWidgets";

export const metadata: Metadata = { title: "Beranda · Cleanova Circle", robots: { index: false } };

const ICON = {
  camera:
    "M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316ZM16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z",
};

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

const DAY = 86400000;
const railItem = (vertical: boolean) => `snap-start ${vertical ? "w-[44vw] max-w-[200px] sm:w-[190px]" : "w-[280px] sm:w-[320px]"}`;

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = session.user.id as string;

  const [videos, progressRecords, articles, categories, likeGroups, jewelry, glowPosts, account] = await Promise.all([
    prisma.video.findMany({ orderBy: { createdAt: "desc" }, include: { Category: true } }),
    prisma.progress.findMany({ where: { userId } }),
    prisma.article.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.like.groupBy({ by: ["videoId"], _count: { videoId: true }, orderBy: { _count: { videoId: "desc" } }, take: 12 }),
    prisma.jewelryItem.findMany({ where: { userId }, select: { id: true, name: true, type: true, photoUrl: true, intervalDays: true, lastCleanedAt: true, createdAt: true } }),
    prisma.glowPost.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 10,
      select: { id: true, afterUrl: true, caption: true },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } }),
  ]);

  type V = (typeof videos)[number];
  const toCard = (v: V): CardVideo => ({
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
  const entry = (v: V) => ({ video: toCard(v), progress: progressMap.get(v.id), likeCount: likeMap.get(v.id) });

  /* ----------------------------- Sapaan ----------------------------- */
  // eslint-disable-next-line react-hooks/purity -- dihitung sekali per request di server
  const now = Date.now();
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", hour: "numeric", hourCycle: "h23" }).format(now));
  const greeting = hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
  const firstName = (session.user.name || "Member").split(" ")[0];
  const asType = (t: string): JewelryType => (isJewelryType(t) ? t : "perak");

  const care = jewelry.map((it) => ({ it, s: careStatus(it, now) })).sort((a, b) => a.s.dueAt - b.s.dueAt);
  const dueCare = care.filter(({ s }) => isDueState(s.state));
  const contextLine =
    jewelry.length === 0
      ? "Mulai dengan Cek Kilau, lalu simpan koleksimu di Lemari."
      : dueCare.length
        ? `${dueCare.length} koleksi menunggu dirawat. Cukup 10 menit hari ini.`
        : "Semua koleksimu kinclong. Ini inspirasi untuk hari ini.";

  /* ----------------------------- Sorotan ----------------------------- */
  const toVideoSpot = (v: V): SpotlightItem => ({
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
  let spotlight: SpotlightItem[] = [...videos.filter((v) => v.isFeatured).map(toVideoSpot), ...articles.filter((a) => a.isFeatured).map(toArticleSpot)];
  if (spotlight.length === 0) spotlight = [...videos.slice(0, 2).map(toVideoSpot), ...articles.slice(0, 2).map(toArticleSpot)];

  /* ------------------------- Tip kilau hari ini ------------------------- */
  const dayIndex = Math.floor((now + 7 * 3600000) / DAY);
  const ownedTypes = [...new Set(jewelry.map((j) => asType(j.type)))];
  const tipPool = ownedTypes.length ? ownedTypes : CARE_PROFILES.map((p) => p.key);
  const tipType = tipPool[dayIndex % tipPool.length];
  const tipProfile = CARE_MAP[tipType];
  const tips = [
    tipType === "mutiara" ? "Jangan direndam. Oles dengan sikat yang dibasahi cairan, lalu lap sampai kering." : `Rendam ${tipProfile.soak}, sikat lembut, lalu bilas sampai bersih.`,
    ...tipProfile.avoid.map((a) => `Hindari ${a.charAt(0).toLowerCase()}${a.slice(1)}`),
  ];
  const tipText = tips[dayIndex % tips.length];

  /* ------------------------------ Video ------------------------------ */
  const continueWatching = progressRecords
    .filter((p) => p.watchedSeconds > 0 && !p.isCompleted)
    .sort((a, b) => b.watchedSeconds - a.watchedSeconds)
    .map((p) => videos.find((v) => v.id === p.videoId))
    .filter((v): v is V => !!v)
    .slice(0, 10);

  const searchable = videos.map((v) => ({ ...v, categoryName: v.Category?.name ?? null }));
  const forYou: V[] = [];
  if (ownedTypes.length) {
    for (const t of ownedTypes) {
      for (const v of matchVideos(searchable, t, [], 3)) if (!forYou.some((x) => x.id === v.id)) forYou.push(v);
    }
  } else {
    forYou.push(...videos.filter((v) => v.Category?.name === "Tutorial"));
  }
  const forYouList = forYou.slice(0, 8);

  const popular = videos.filter((v) => likeMap.has(v.id)).sort((a, b) => (likeMap.get(b.id) ?? 0) - (likeMap.get(a.id) ?? 0));
  const hubGroups: HubGroup[] = [
    { key: "baru", label: "Terbaru", entries: videos.slice(0, 12).map(entry) },
    { key: "populer", label: "Populer", entries: popular.map(entry) },
    ...categories.map((c) => ({ key: c.id, label: c.name, entries: videos.filter((v) => v.categoryId === c.id).map(entry) })),
  ];

  const latestArticles = articles.slice(0, 3).map((a) => ({ ...a, excerpt: a.excerpt || stripMarkdown(a.content).slice(0, 140) }));

  /* --------------------------- Meter kilau --------------------------- */
  const total = jewelry.length;
  const kilauPct = total ? Math.round(((total - dueCare.length) / total) * 100) : 0;
  const watched = progressRecords.filter((p) => p.isCompleted).length;
  const primaryCta =
    total === 0
      ? { href: "/dashboard/cek-kilau", label: "Mulai Cek Kilau" }
      : dueCare.length
        ? { href: "/dashboard/lemari", label: `Rawat ${dueCare.length} koleksi` }
        : { href: "/dashboard/lemari?baru=1", label: "Tambah koleksi" };
  const secondaryCta = total === 0 ? { href: "/dashboard/lemari?baru=1", label: "Isi lemari" } : { href: "/dashboard/videos", label: "Tonton tutorial" };
  const { year, month, day } = jakartaYearMonth(now);

  return (
    <div className="mx-auto max-w-6xl space-y-12 sm:space-y-14">
      {/* Pembuka: verifikasi email, sapaan, semua fitur */}
      <div className="space-y-4 sm:space-y-5">
        {account?.email && !account.emailVerifiedAt && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-amber-900">
              <b className="font-semibold">Verifikasi emailmu.</b> Invoice, resi, dan pengingat rawat dikirim ke <span className="break-all font-medium">{account.email}</span>. Salah ketik?{" "}
              <Link href="/dashboard/profile" className="font-semibold underline underline-offset-2">Ganti di Profil</Link>
            </p>
            <VerifyEmailButton label="Kirim link verifikasi" className="flex-shrink-0 self-start rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-plum disabled:opacity-50 sm:self-auto" />
          </div>
        )}

        {/* Sapaan + meter kilau */}
        <section
          aria-labelledby="sapaan"
          className="relative overflow-hidden rounded-[2rem] p-6 text-white shadow-[0_30px_60px_-36px_rgba(42,23,72,0.95)] sm:p-8 lg:p-10"
          style={{ background: "radial-gradient(70% 110% at 100% 0%, rgba(240,212,140,0.24) 0%, transparent 55%), radial-gradient(130% 120% at 0% 100%, #5a3596 0%, #2a1748 55%, #170b2c 100%)" }}
        >
          {[[97, 5, 9], [52, 6, 7], [78, 3, 6], [33, 4, 5]].map(([x, y, size], i) => (
            <span key={i} aria-hidden="true" className="pointer-events-none absolute animate-twinkle font-serif leading-none text-[#f0d48c]" style={{ left: `${x}%`, top: `${y}%`, fontSize: size * 2, animationDelay: `${i * 0.8}s` }}>
              ✦
            </span>
          ))}
          <div className="relative grid items-center gap-7 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10">
            <div>
              <p className="eyebrow text-[#f0d48c]">{formatDateID(now, { weekday: "long", day: "numeric", month: "long" })}</p>
              <h1 id="sapaan" className="display mt-3 text-[2.5rem] leading-[1.05] sm:text-5xl">
                {greeting}, <span className="font-serif font-normal italic tracking-tight text-lavender">{firstName}.</span>
              </h1>
              <p className="mt-3 flex items-center gap-2 text-sm text-white/75 sm:text-base">
                {dueCare.length > 0 && <span aria-hidden="true" className="h-2 w-2 flex-shrink-0 animate-pulse rounded-full bg-[#f0d48c]" />}
                {contextLine}
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href={primaryCta.href} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-[#f0d48c]">
                  {primaryCta.label} <span aria-hidden="true">→</span>
                </Link>
                <Link href={secondaryCta.href} className="inline-flex items-center rounded-full border border-white/30 px-5 py-3 text-sm font-semibold transition-colors hover:border-white">
                  {secondaryCta.label}
                </Link>
              </div>
            </div>

            <Link
              href="/dashboard/lemari"
              aria-label="Meter kilau, buka Lemari Perhiasan"
              className="group flex items-center gap-5 rounded-[1.5rem] bg-white/[0.07] p-4 ring-1 ring-white/10 transition-colors hover:bg-white/[0.11] md:w-60 md:flex-col md:gap-4 md:p-5"
            >
              <span className="relative h-24 w-24 flex-shrink-0 md:h-32 md:w-32">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                  <defs>
                    <linearGradient id="meter-emas" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#fff1c7" />
                      <stop offset="55%" stopColor="#e2bb63" />
                      <stop offset="100%" stopColor="#b48a45" />
                    </linearGradient>
                  </defs>
                  <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
                  <circle cx="60" cy="60" r="50" fill="none" stroke="url(#meter-emas)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(kilauPct / 100) * 314.16} 314.16`} />
                </svg>
                <span className="absolute inset-0 grid place-content-center text-center">
                  <span className="font-serif text-2xl leading-none md:text-3xl">{total ? `${kilauPct}%` : "–"}</span>
                  <span className="mt-1 text-[10px] uppercase tracking-wider text-white/60">{total ? "terawat" : "kosong"}</span>
                </span>
              </span>
              <dl className="grid flex-1 grid-cols-3 gap-2 text-center md:w-full">
                {[
                  [`${total}/${LEMARI_CAPACITY}`, "koleksi"],
                  [`${dueCare.length}`, "perlu rawat"],
                  [`${watched}`, "video selesai"],
                ].map(([n, l]) => (
                  <div key={l}>
                    <dt className="sr-only">{l}</dt>
                    <dd className="font-serif text-xl leading-none text-[#f3dc9f]">{n}</dd>
                    <dd className="mt-1 text-[10px] leading-tight text-white/60">{l}</dd>
                  </div>
                ))}
              </dl>
            </Link>
          </div>
        </section>

        {/* Semua fitur */}
        <nav aria-labelledby="semua-fitur" className="rounded-[1.75rem] border border-stone-200/80 bg-white p-4 sm:p-6">
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2 id="semua-fitur" className="text-lg font-semibold tracking-tight sm:text-xl">
              Semua <span className="font-serif font-normal italic text-plum">fitur</span>
            </h2>
            <p className="text-xs text-stone-500">Ketuk untuk mulai</p>
          </div>
          <ul className="mt-5 grid grid-cols-4 gap-x-2 gap-y-5 md:grid-cols-8">
            {FEATURE_GRID.map((item) => {
              const [bg, bg2, fg] = item.tone;
              const badge = item.href === NAV.lemari.href ? dueCare.length : 0;
              return (
                <li key={item.href}>
                  <Link href={item.href} className="group flex flex-col items-center gap-2 text-center">
                    <span
                      className="relative grid h-14 w-14 place-items-center rounded-[1.2rem] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_18px_-14px_rgba(42,23,72,0.7)] transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_16px_24px_-14px_rgba(42,23,72,0.7)] sm:h-16 sm:w-16"
                      style={{ background: `linear-gradient(150deg, ${bg} 10%, ${bg2})`, color: fg }}
                    >
                      <Icon d={item.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
                      {item.badge === "live" && (
                        <span aria-hidden="true" className="absolute right-1.5 top-1.5 flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                        </span>
                      )}
                      {badge > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                          {badge}
                          <span className="sr-only"> perlu dirawat</span>
                        </span>
                      )}
                    </span>
                    <span className="text-[11.5px] font-semibold leading-tight text-ink sm:text-xs">{item.short ?? item.label}</span>
                    <span className="hidden text-[11px] leading-tight text-stone-500 lg:block">{item.hint}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Kilau hari ini */}
      <section aria-labelledby="hari-ini">
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
          <h2 id="hari-ini" className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Kilau <span className="font-serif font-normal italic text-plum">hari ini</span>
          </h2>
          <p className="text-xs text-stone-500 md:hidden">Geser →</p>
        </div>
        <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max snap-x snap-mandatory gap-3 md:grid md:w-auto md:grid-cols-3 md:gap-4">
            <div className="w-[78vw] max-w-[330px] snap-start md:w-auto md:max-w-none">
              <GoldWidget />
            </div>
            <div className="w-[78vw] max-w-[330px] snap-start md:w-auto md:max-w-none">
              <ZodiacWidget year={year} month={month} day={day} />
            </div>
            <div className="w-[78vw] max-w-[330px] snap-start md:w-auto md:max-w-none">
              <Link href="/dashboard/cek-kilau" className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-stone-200/80 bg-white">
                <span className="relative block h-28 flex-shrink-0 overflow-hidden">
                  <Image src={typePhoto(tipType)} alt="" fill sizes="330px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                  <span className="absolute bottom-3 left-4 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-plum">Tip kilau · {tipProfile.label}</span>
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="flex-1 font-serif text-lg italic leading-snug text-ink">“{tipText}”</span>
                  <span className="mt-4 text-sm font-semibold text-plum group-hover:underline">Cek kondisi {tipProfile.short.toLowerCase()}-mu →</span>
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Sorotan + lemari */}
      <section aria-label="Sorotan dan lemari" className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="lg:col-span-8">
          {spotlight.length > 0 ? (
            <HeroCarouselClient items={spotlight} compact />
          ) : (
            <EmptyState title="Konten segera hadir" text="Tim Cleanova sedang menyiapkan video dan artikel perawatan untuk kamu." />
          )}
        </div>

        <div className="order-first flex flex-col gap-4 lg:order-none lg:col-span-4 lg:gap-5">
          <Link href="/dashboard/lemari" className="group block" aria-label="Buka Lemari Perhiasan">
            <BoxShell
              compact
              title={`Lemari ${firstName}`}
              subtitle={jewelry.length === 0 ? "Masih kosong" : dueCare.length ? `${dueCare.length} perlu dirawat` : "Semua terawat"}
              className="transition-transform duration-500 group-hover:-translate-y-0.5"
            >
              <ul className="grid grid-cols-4 gap-2">
                {care.slice(0, 4).map(({ it, s }) => (
                  <li key={it.id}>
                    <Compartment compact name={it.name} type={asType(it.type)} photoUrl={it.photoUrl} status={s} statusLabel={statusText(s)} />
                  </li>
                ))}
                {Array.from({ length: Math.max(0, 4 - care.length) }, (_, i) => (
                  <li key={`slot-${i}`}>
                    <EmptySlot compact />
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-center justify-between gap-3 px-1 text-xs text-white/80">
                <span className="truncate">
                  {jewelry.length === 0 ? "Simpan koleksimu, kami ingatkan jadwalnya." : dueCare.length ? `${dueCare[0].it.name}: ${statusText(dueCare[0].s).toLowerCase()}` : `${jewelry.length} koleksi tersimpan rapi`}
                </span>
                <span className="whitespace-nowrap font-semibold text-white">{jewelry.length ? "Buka →" : "Isi →"}</span>
              </p>
            </BoxShell>
          </Link>

        </div>
      </section>

      {continueWatching.length > 0 && (
        <section>
          <SectionHeader title="Lanjutkan" accent="menonton" />
          <Rail>
            {continueWatching.map((v) => (
              <div key={v.id} className={railItem(isVerticalVideo(v))}>
                <VideoCard video={toCard(v)} progress={progressMap.get(v.id)} />
              </div>
            ))}
          </Rail>
        </section>
      )}

      {/* Rekomendasi sesuai lemari */}
      {forYouList.length > 0 && (
        <section>
          <SectionHeader
            title={ownedTypes.length ? "Untuk" : "Mulai dari"}
            accent={ownedTypes.length ? "koleksimu" : "dasar"}
            description={ownedTypes.length ? "Dipilih berdasarkan isi Lemari-mu." : "Panduan langkah demi langkah untuk pemula."}
            href="/dashboard/videos"
          />
          <Rail>
            <div className="w-[44vw] max-w-[200px] snap-start sm:w-[190px]">
              <Link
                href={ownedTypes.length ? "/dashboard/lemari" : "/dashboard/lemari?baru=1"}
                className="group relative flex aspect-[9/16] flex-col justify-between overflow-hidden rounded-2xl bg-plum-deep p-4 text-white"
              >
                <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-500/30 blur-2xl" />
                <div className="relative flex -space-x-3">
                  {(ownedTypes.length ? ownedTypes : (["perak", "emas", "jam"] as JewelryType[])).slice(0, 4).map((t) => (
                    <span key={t} className="rounded-full ring-2 ring-plum-deep">
                      <Swatch type={t} size={40} />
                    </span>
                  ))}
                </div>
                <div className="relative">
                  <p className="text-lg font-semibold leading-snug">
                    {ownedTypes.length ? `Untuk ${ownedTypes.map((t) => CARE_MAP[t].short.toLowerCase()).slice(0, 3).join(", ")}-mu` : "Isi lemari untuk rekomendasi personal"}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-lavender">
                    {ownedTypes.length ? "Lihat lemari" : "Tambah koleksi"} <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
                  </span>
                </div>
              </Link>
            </div>
            {forYouList.map((v) => (
              <div key={v.id} className={railItem(isVerticalVideo(v))}>
                <VideoCard video={toCard(v)} progress={progressMap.get(v.id)} />
              </div>
            ))}
          </Rail>
        </section>
      )}

      {/* Pusat video */}
      {videos.length > 0 && (
        <section>
          <SectionHeader title="Jelajahi" accent="video" href="/dashboard/videos" />
          <VideoHub groups={hubGroups} />
        </section>
      )}

      {/* Galeri Kilau */}
      <section>
        <SectionHeader title="Galeri" accent="Kilau" description="Hasil nyata dari sesama member." href={glowPosts.length ? "/dashboard/galeri" : undefined} linkLabel="Lihat galeri" />
        <Rail>
          <div className="w-[44vw] max-w-[200px] snap-start sm:w-[190px]">
            <Link
              href="/dashboard/galeri?unggah=1"
              className="group flex aspect-[4/5] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-plum/25 bg-lavender-soft/50 p-4 text-center transition-colors hover:border-plum/60 hover:bg-lavender-soft"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-plum text-white transition-transform group-hover:scale-110">
                <Icon d={ICON.camera} />
              </span>
              <span className="text-sm font-semibold text-plum">Unggah hasilmu</span>
              <span className="text-xs text-stone-500">Foto sebelum &amp; sesudah</span>
            </Link>
          </div>
          {glowPosts.map((g) => (
            <Link key={g.id} href="/dashboard/galeri" className="group relative block aspect-[4/5] w-[44vw] max-w-[200px] snap-start overflow-hidden rounded-2xl bg-lavender-soft sm:w-[190px]">
              <Image src={g.afterUrl} alt={g.caption || "Hasil member"} fill unoptimized sizes="200px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10">
                <span className="line-clamp-2 text-xs font-medium text-white">{g.caption || "Kinclong lagi ✨"}</span>
              </span>
            </Link>
          ))}
          {glowPosts.length === 0 && (
            <div className="flex w-[64vw] max-w-[320px] snap-start flex-col justify-center rounded-2xl bg-white p-5 sm:w-[300px]">
              <p className="font-serif text-xl italic leading-snug">Jadilah yang pertama tampil di galeri.</p>
              <p className="mt-2 text-sm text-stone-500">Foto sebelum dibersihkan, rawat, lalu foto lagi dari sudut yang sama.</p>
            </div>
          )}
        </Rail>
      </section>

      {latestArticles.length > 0 && (
        <section>
          <SectionHeader title="Bacaan" accent="terbaru" href="/dashboard/articles" />
          <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {latestArticles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
