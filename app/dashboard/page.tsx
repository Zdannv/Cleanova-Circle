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

export const metadata: Metadata = { title: "Beranda · Cleanova Circle", robots: { index: false } };

const ICON = {
  sparkle:
    "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z",
  box: "m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z",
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

  const quickActions = [
    { href: "/dashboard/cek-kilau", label: "Cek Kilau", hint: "Cara rawat yang pas", icon: ICON.sparkle },
    { href: "/dashboard/lemari?baru=1", label: "Tambah koleksi", hint: "Isi lemarimu", icon: ICON.box },
    { href: "/dashboard/galeri?unggah=1", label: "Unggah hasil", hint: "Pamer kilaunya", icon: ICON.camera },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-12 sm:space-y-14">
      {/* Sapaan + aksi cepat */}
      <header className="flex flex-col gap-6">
        {account?.email && !account.emailVerifiedAt && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-amber-900">
              <b className="font-semibold">Verifikasi emailmu.</b> Invoice, resi, dan pengingat rawat dikirim ke <span className="break-all font-medium">{account.email}</span>. Salah ketik?{" "}
              <Link href="/dashboard/profile" className="font-semibold underline underline-offset-2">Ganti di Profil</Link>
            </p>
            <VerifyEmailButton label="Kirim link verifikasi" className="flex-shrink-0 self-start rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-plum disabled:opacity-50 sm:self-auto" />
          </div>
        )}
        <div>
          <p className="eyebrow text-amber-700">{formatDateID(now, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="display mt-3 text-4xl text-ink sm:text-5xl">
            {greeting}, <span className="font-serif italic font-normal tracking-tight text-plum">{firstName}.</span>
          </h1>
          <p className="mt-3 flex items-center gap-2 text-stone-500">
            {dueCare.length > 0 && <span aria-hidden="true" className="h-2 w-2 flex-shrink-0 animate-pulse rounded-full bg-amber-500" />}
            {contextLine}
          </p>
        </div>
        <nav aria-label="Aksi cepat" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
          <ul className="flex w-max gap-2">
            {quickActions.map((a) => (
              <li key={a.href}>
                <Link
                  href={a.href}
                  className="group flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white py-2.5 pl-2.5 pr-4 transition-all hover:-translate-y-0.5 hover:border-plum/30 hover:shadow-lg hover:shadow-plum/5"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-lavender-soft text-plum transition-colors group-hover:bg-plum group-hover:text-white">
                    <Icon d={a.icon} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{a.label}</span>
                    <span className="block text-xs text-stone-500">{a.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* Hari ini: sorotan + lemari + tip */}
      <section aria-label="Hari ini" className="grid gap-4 lg:grid-cols-12 lg:gap-5">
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

          <article className="relative flex flex-1 flex-col overflow-hidden rounded-[1.75rem] border border-stone-200/80 bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-2xl">
                <Image src={typePhoto(tipType)} alt="" fill sizes="48px" className="object-cover" />
              </span>
              <div>
                <p className="eyebrow text-amber-700">Tip kilau hari ini</p>
                <p className="text-sm font-semibold">{tipProfile.label}</p>
              </div>
            </div>
            <p className="mt-4 flex-1 font-serif text-lg italic leading-snug text-ink">“{tipText}”</p>
            <Link href="/dashboard/cek-kilau" className="mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-plum hover:underline">
              Cek kondisi {tipProfile.short.toLowerCase()}-mu <span aria-hidden="true">→</span>
            </Link>
          </article>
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
