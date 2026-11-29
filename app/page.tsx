import Link from "next/link";
import Image from "next/image";
import prisma from "../lib/prisma";
import Wordmark from "../components/Wordmark";
import LazyVideo from "../components/LazyVideo";
import ReelsStrip from "../components/ReelsStrip";
import { DEFAULT_TEXTS, isVideoSrc, resolveSections, type LandingTextKey, type MediaRef } from "../lib/landing";
import { getServerSession } from "next-auth";
import { authOptions } from "./api/auth/[...nextauth]/route";
import { Swatch } from "./dashboard/components/Swatch";

const ArrowIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
);

const Sparkle = ({ className = "w-3 h-3" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" />
  </svg>
);

const WhatsAppIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

const InstagramIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  </svg>
);

const TikTokIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.89-.74-3.94-1.78-.22-.22-.41-.47-.59-.73v7.02c0 3.32-2.23 6.47-5.59 7.15-3.36.68-6.94-1.25-7.98-4.54-1.04-3.29.62-7.14 3.91-8.15.86-.27 1.77-.32 2.66-.2v4.07c-1.12-.34-2.39-.07-3.23.75-.84.82-1.08 2.14-.59 3.2.49 1.06 1.71 1.73 2.88 1.51 1.17-.22 2.01-1.34 2-2.53V.02z" />
  </svg>
);

/** Gambar atau video (dari CMS) yang memenuhi wadahnya. */
function MediaFill({ media, alt, sizes, eager = false, label }: { media: MediaRef; alt: string; sizes: string; eager?: boolean; label?: string }) {
  if (isVideoSrc(media.src)) {
    return <LazyVideo eager={eager} src={media.src} poster={media.poster || undefined} label={label} className="absolute inset-0 h-full w-full object-cover" />;
  }
  return <Image src={media.src} alt={alt} fill priority={eager} sizes={sizes} unoptimized={media.src.startsWith("http")} className="object-cover" />;
}

const isRemote = (src: string) => src.startsWith("http");

/** Fitur khusus member yang dipamerkan di landing page. */
const CIRCLE_FEATURES = [
  {
    key: "cek",
    href: "/dashboard/cek-kilau",
    title: "Cek Kilau",
    text: "Cek kondisi perhiasan, jam & aksesori dalam 30 detik.",
    points: ["Skor kilau", "Tips sesuai kondisi", "Produk yang pas"],
    image: "/media/circle-cek-kilau.jpg",
    alt: "Tangan memakai jam tangan dan gelang",
    video: null,
  },
  {
    key: "lemari",
    href: "/dashboard/lemari",
    title: "Lemari Perhiasan",
    text: "Catat koleksimu, kami yang ingat jadwalnya.",
    points: ["Notif pengingat", "Jadwal per barang", "Riwayat perawatan"],
    image: "/media/circle-lemari.jpg",
    alt: "Kotak perhiasan berisi anting dan cincin",
    video: null,
  },
  {
    key: "galeri",
    href: "/dashboard/galeri",
    title: "Galeri Kilau",
    text: "Hasil nyata dari sesama member.",
    points: ["Geser before–after", "Kasih reaksi", "Dikurasi tim Cleanova"],
    image: "/media/reel-hasil.jpg",
    alt: "Perhiasan emas setelah dibersihkan",
    video: "/media/reel-hasil.mp4",
  },
] as const;

export default async function Home() {
  const [landingPage, products, session] = await Promise.all([
    prisma.landingPage.findUnique({ where: { id: "default" } }),
    prisma.product.findMany({
      where: { isActive: true },
      take: 4,
      orderBy: [{ soldCount: "desc" }, { createdAt: "desc" }],
    }),
    getServerSession(authOptions),
  ]);
  const isMember = !!session?.user;
  const memberHref = (path: string) => (isMember ? path : "/register");

  const s = resolveSections(landingPage?.sections);

  const t = (key: LandingTextKey) => (landingPage?.[key] as string | undefined)?.trim() || DEFAULT_TEXTS[key];
  const content = {
    whatsappUrl: t("whatsappUrl"),
    heroTitle: t("heroTitle"),
    heroSubtitle: t("heroSubtitle"),
    eduSubtitle: t("featureSubtitle"),
    eduTitle: t("featureTitle"),
    features: ([1, 2, 3] as const).map((n) => ({
      title: t(`feature${n}Title`),
      description: t(`feature${n}Description`),
      imageUrl: t(`feature${n}ImageUrl`),
    })),
    valueTitle: t("valueTitle"),
    values: [t("valueCard1Title"), t("valueCard2Title"), t("valueCard3Title")],
    shopCardTitle: t("shopCardTitle"),
    eduCardTitle: t("eduCardTitle"),
    ctaTitle: t("ctaTitle"),
    ctaSubtitle: t("ctaSubtitle"),
  };

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(val);

  const fewProducts = products.length <= 2;

  return (
    <div className="min-h-screen bg-mist text-ink font-sans dark:bg-stone-950 dark:text-stone-50">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-mist/85 backdrop-blur-xl dark:border-stone-800 dark:bg-stone-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px] lg:px-10">
          <Link href="/" aria-label="Cleanova, ke beranda" className="text-plum dark:text-lavender text-[15px] sm:text-base">
            <Wordmark />
          </Link>

          <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-8 text-sm font-medium text-stone-600 dark:text-stone-300">
            <a href="#produk" className="hover:text-ink dark:hover:text-white transition-colors">Produk</a>
            <a href="#cara-pakai" className="hover:text-ink dark:hover:text-white transition-colors">Cara Pakai</a>
            <a href="#komunitas" className="hover:text-ink dark:hover:text-white transition-colors">Komunitas</a>
            <a href="#circle" className="hover:text-ink dark:hover:text-white transition-colors">Circle</a>
            <a href="#tersedia" className="hover:text-ink dark:hover:text-white transition-colors">Tersedia Di</a>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-200/60 dark:text-stone-200 dark:hover:bg-stone-800 transition-colors"
            >
              <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
              </svg>
              <span className="hidden sm:inline">Circle</span>
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-4 sm:px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-plum transition-colors dark:bg-white dark:text-ink dark:hover:bg-lavender"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
              </svg>
              Toko
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero: triptych video */}
        <section className="relative h-[calc(100svh-64px)] lg:h-[calc(100svh-72px)] min-h-[560px] max-h-[940px] overflow-hidden bg-plum-deep">
          <div className="absolute inset-0 grid gap-[3px] md:grid-cols-3">
            {[0, 1, 2].map((i) => {
              const media = s.hero.media[i] ?? s.hero.media[0];
              if (!media) return null;
              // Di HP hanya panel tengah yang tampil.
              return (
                <div key={i} className={`relative ${i === 1 ? "" : "hidden md:block"}`}>
                  <MediaFill media={media} alt="Produk Cleanova" sizes="(max-width: 768px) 100vw, 33vw" eager />
                </div>
              );
            })}
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/5" />

          <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-10 sm:px-6 sm:pb-14 lg:px-10 animate-rise">
            <p className="eyebrow flex items-center gap-2 text-lavender">
              <Sparkle className="w-3 h-3" /> Skincare untuk Perhiasan
            </p>
            <h1 className="mt-5">
              <span className="display block uppercase text-[13vw] sm:text-7xl xl:text-8xl text-white">{content.heroTitle}</span>
              <span className="mt-2 block font-serif italic font-normal text-4xl sm:text-5xl xl:text-6xl leading-[1.05] tracking-tight text-lavender">
                {content.heroSubtitle}
              </span>
            </h1>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                href="/shop"
                className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-7 py-4 text-sm font-semibold text-ink hover:bg-lavender transition-colors"
              >
                {content.shopCardTitle}
                <ArrowIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-full border border-white/40 px-7 py-4 text-sm font-semibold text-white backdrop-blur-sm hover:border-white hover:bg-white/10 transition-colors"
              >
                {content.eduCardTitle}
              </Link>
            </div>
          </div>
        </section>

        {/* Marquee */}
        <div className="overflow-hidden border-b border-amber-200/70 bg-lavender text-plum-deep dark:border-stone-800 dark:bg-amber-950 dark:text-lavender" aria-label="Keunggulan Cleanova">
          <div className="flex w-max animate-marquee py-4">
            {[0, 1].map((dup) => (
              <ul key={dup} className="flex shrink-0 items-center" aria-hidden={dup === 1}>
                {s.marquee.map((item) => (
                  <li key={item} className="flex items-center gap-8 pr-8 text-sm sm:text-base font-semibold uppercase tracking-[0.14em] whitespace-nowrap">
                    {item}
                    <Sparkle className="w-3 h-3 opacity-60" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        {/* Lookbook bento */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-8 sm:mb-10 flex items-end justify-between gap-6">
              <h2 className="display text-4xl sm:text-5xl lg:text-6xl text-ink dark:text-white">
                {s.lookbook.title} <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">{s.lookbook.accent}</span>
              </h2>
              <a href={s.links.instagram} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-2 text-sm font-semibold text-ink dark:text-white whitespace-nowrap">
                <InstagramIcon /> @cleanovaofficial
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-2 lg:h-[720px]">
              <figure className="group relative col-span-2 aspect-[4/5] overflow-hidden rounded-2xl bg-lavender-soft lg:row-span-2 lg:aspect-auto">
                <Image src={s.lookbook.model.image} alt={s.lookbook.model.caption} fill unoptimized={isRemote(s.lookbook.model.image)} sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover object-top transition-transform duration-[1.2s] ease-out group-hover:scale-[1.03]" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-6 sm:p-8 text-white">
                  <p className="font-serif italic text-3xl sm:text-4xl leading-tight max-w-md text-balance">{s.lookbook.model.caption}</p>
                  {s.lookbook.model.subcaption && <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/80">{s.lookbook.model.subcaption}</p>}
                </figcaption>
              </figure>
              <figure className="group relative aspect-square overflow-hidden rounded-2xl bg-lavender-soft lg:aspect-auto">
                <Image src={s.lookbook.tiles[0]?.image ?? ""} alt={s.lookbook.tiles[0]?.alt ?? ""} fill unoptimized={isRemote(s.lookbook.tiles[0]?.image ?? "")} sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
              </figure>
              <div className="flex aspect-square flex-col justify-between rounded-2xl bg-plum p-5 sm:p-7 text-white lg:aspect-auto">
                <p className="eyebrow text-lavender">{content.valueTitle}</p>
                <ol className="space-y-2.5 sm:space-y-3">
                  {content.values.map((value, i) => (
                    <li key={i} className="flex items-baseline gap-3">
                      <span className="text-xs font-semibold text-lavender">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-base sm:text-xl font-semibold leading-snug tracking-tight">{value}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <figure className="group relative aspect-square overflow-hidden rounded-2xl bg-lavender-soft lg:aspect-auto">
                <Image src={s.lookbook.tiles[1]?.image ?? ""} alt={s.lookbook.tiles[1]?.alt ?? ""} fill unoptimized={isRemote(s.lookbook.tiles[1]?.image ?? "")} sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
              </figure>
              <figure className="group relative aspect-square overflow-hidden rounded-2xl bg-lavender-soft lg:aspect-auto">
                <Image src={s.lookbook.tiles[2]?.image ?? ""} alt={s.lookbook.tiles[2]?.alt ?? ""} fill unoptimized={isRemote(s.lookbook.tiles[2]?.image ?? "")} sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
              </figure>
            </div>
          </div>
        </section>

        {/* Produk */}
        <section id="produk" className="scroll-mt-20 pb-20 sm:pb-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="flex items-end justify-between gap-6 mb-8 sm:mb-10">
              <h2 className="display text-4xl sm:text-5xl lg:text-6xl text-ink dark:text-white">
                Produk <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">unggulan</span>
              </h2>
              <Link href="/shop" className="group hidden sm:inline-flex items-center gap-2 text-sm font-semibold text-ink dark:text-white whitespace-nowrap">
                Lihat semua
                <ArrowIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 py-20 text-center dark:border-stone-700">
                <p className="text-stone-500 dark:text-stone-400">Produk segera hadir.</p>
                <Link href="/shop" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-plum dark:text-lavender">
                  Kunjungi toko <ArrowIcon className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className={`grid gap-x-4 gap-y-10 sm:gap-x-6 ${fewProducts ? "sm:grid-cols-2" : "grid-cols-2 lg:grid-cols-4"}`}>
                {products.map((product) => {
                  const isOut = product.stock <= 0;
                  return (
                    <Link key={product.id} href={`/shop/${product.slug}`} className="group block">
                      <div className={`relative overflow-hidden rounded-2xl bg-lavender-soft dark:bg-stone-900 aspect-square`}>
                        {product.imageUrl ? (
                          <Image
                            src={product.imageUrl}
                            alt={product.name}
                            fill
                            sizes={fewProducts ? "(max-width: 640px) 100vw, 50vw" : "(max-width: 1024px) 50vw, 25vw"}
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                            unoptimized
                          />
                        ) : (
                          <div className="absolute inset-0 grid place-items-center text-sm text-stone-400">Tidak ada gambar</div>
                        )}
                        {isOut && (
                          <span className="absolute left-4 top-4 rounded-full bg-ink px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-white">
                            Habis
                          </span>
                        )}
                        <span className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white text-ink opacity-0 translate-y-2 shadow-sm transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
                          <ArrowIcon className="w-4 h-4" />
                        </span>
                      </div>
                      <div className="mt-4 flex items-start justify-between gap-4">
                        <h3 className="font-semibold text-base sm:text-lg text-ink dark:text-white leading-snug">{product.name}</h3>
                        <div className="text-right">
                          <p className="font-semibold text-base sm:text-lg text-ink dark:text-white whitespace-nowrap">{formatRupiah(product.price)}</p>
                          {product.compareAtPrice && product.compareAtPrice > product.price && (
                            <p className="text-xs text-stone-400 line-through">{formatRupiah(product.compareAtPrice)}</p>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            <Link href="/shop" className="mt-10 flex sm:hidden items-center justify-center gap-2 rounded-full border border-stone-300 py-3.5 text-sm font-semibold dark:border-stone-700">
              Lihat semua produk <ArrowIcon className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* Cara Pakai: video */}
        <section id="cara-pakai" className="scroll-mt-20 bg-white py-20 sm:py-28 dark:bg-stone-900">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-8 sm:mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="display text-4xl sm:text-5xl lg:text-6xl text-ink dark:text-white">
                {s.steps.title} <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">{s.steps.accent}</span>
              </h2>
              <span className="rounded-full bg-lavender-soft px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-plum dark:bg-stone-800 dark:text-lavender">{s.steps.badge}</span>
            </div>

            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0">
              <ol className="flex w-max snap-x snap-mandatory gap-3 sm:grid sm:w-auto sm:grid-cols-3 sm:gap-6">
                {s.steps.items.map((step, i) => (
                  <li key={i} className="relative w-[78vw] max-w-[360px] shrink-0 snap-start overflow-hidden rounded-2xl bg-stone-900 sm:w-auto sm:max-w-none">
                    <div className="relative aspect-[4/5]">
                      <LazyVideo src={step.video} poster={step.poster || undefined} label={`Langkah ${i + 1}: ${step.title}`} className="absolute inset-0 h-full w-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />
                      <span className="display absolute left-5 top-4 text-6xl text-white/90">{String(i + 1).padStart(2, "0")}</span>
                      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white">
                        <h3 className="text-2xl font-semibold tracking-tight">{step.title}</h3>
                        <p className="mt-1 text-sm text-white/80">{step.text}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Komunitas: reels */}
        <section id="komunitas" className="scroll-mt-20 overflow-hidden py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-8 sm:mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-amber-700 dark:text-amber-300">{s.reels.eyebrow}</p>
                <h2 className="display mt-4 text-4xl sm:text-5xl lg:text-6xl text-ink dark:text-white">
                  {s.reels.title} <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">{s.reels.accent}</span>
                </h2>
              </div>
              <div className="flex gap-2">
                <a href={s.links.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-plum transition-colors dark:bg-white dark:text-ink">
                  <InstagramIcon /> Instagram
                </a>
                <a href={s.links.tiktok} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-3 text-sm font-semibold text-ink hover:border-ink transition-colors dark:border-stone-700 dark:text-white">
                  <TikTokIcon /> TikTok
                </a>
              </div>
            </div>
            <ReelsStrip reels={s.reels.items.filter((r) => r.video).map((r) => ({ src: r.video, poster: r.poster, caption: r.caption }))} />
          </div>
        </section>

        {/* Cleanova Circle */}
        <section id="circle" className="scroll-mt-20 relative overflow-hidden bg-plum-deep py-20 sm:py-28 text-white">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-amber-500/25 blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-10 sm:mb-12 flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="eyebrow text-lavender">{content.eduSubtitle}</p>
                <h2 className="display mt-4 text-4xl sm:text-5xl text-balance">{content.eduTitle}</h2>
              </div>
              <div className="flex flex-col items-start gap-3">
                <p className="flex items-center gap-2 text-sm text-lavender-soft/85">
                  <Sparkle className="w-3 h-3 text-lavender" />
                  Gratis: Cek Kilau, Lemari Perhiasan &amp; Galeri Kilau.
                </p>
                <Link
                  href="/register"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-lavender px-6 py-3.5 text-sm font-semibold text-plum-deep hover:bg-white transition-colors"
                >
                  Gabung Cleanova Circle
                  <ArrowIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Fitur member Circle */}
            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:overflow-visible lg:px-0">
              <ul className="flex w-max snap-x snap-mandatory gap-3 sm:gap-4 lg:grid lg:w-auto lg:grid-cols-3 lg:gap-6">
                {CIRCLE_FEATURES.map((f) => (
                  <li key={f.key} className="w-[80vw] max-w-[360px] shrink-0 snap-start lg:w-auto lg:max-w-none">
                    <Link href={memberHref(f.href)} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-plum text-white ring-1 ring-white/10 xl:aspect-[4/5]">
                      {f.video ? (
                        <LazyVideo src={f.video} poster={f.image} label={f.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                      ) : (
                        <Image src={f.image} alt={f.alt} fill sizes="(max-width: 1024px) 360px, 33vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-plum-deep via-plum-deep/45 to-transparent" />

                      {/* Contoh tampilan fitur */}
                      <div aria-hidden="true" className="absolute inset-x-4 top-4 sm:inset-x-5 sm:top-5">
                        {f.key === "cek" && (
                          <div className="space-y-2">
                            <div className="flex w-fit items-center gap-3 rounded-2xl bg-white/90 p-2.5 pr-4 text-ink shadow-lg backdrop-blur-md">
                              <span className="relative grid h-12 w-12 place-items-center">
                                <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
                                  <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" className="stroke-lavender-soft" />
                                  <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray="116 126" className="stroke-plum" />
                                </svg>
                                <span className="text-sm font-bold">92</span>
                              </span>
                              <span>
                                <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">Skor Kilau</span>
                                <span className="flex items-center gap-1.5 text-sm font-semibold">
                                  <Swatch type="jam" size={14} /> Jam tangan
                                </span>
                              </span>
                            </div>
                            <div className="ml-6 flex w-fit max-w-[85%] items-start gap-2 rounded-2xl rounded-tl-md bg-plum/90 px-3.5 py-2.5 text-xs leading-snug text-white shadow-lg backdrop-blur-md transition-transform duration-500 group-hover:translate-x-1">
                              <Sparkle className="mt-0.5 h-3 w-3 flex-shrink-0 text-lavender" />
                              Rendam strapnya saja, bodi jam cukup dilap.
                            </div>
                          </div>
                        )}
                        {f.key === "lemari" && (
                          <div className="space-y-2">
                            <div className="flex items-start gap-3 rounded-2xl bg-white/90 p-3 text-ink shadow-lg backdrop-blur-md transition-transform duration-500 group-hover:-translate-y-0.5">
                              <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-plum text-white">
                                <Sparkle className="h-4 w-4" />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-[10px] font-medium text-stone-500">Cleanova Circle · 08.00</span>
                                <span className="block text-sm font-semibold leading-snug">Waktunya merawat cincin perakmu ✨</span>
                              </span>
                            </div>
                            <div className="ml-6 flex items-center gap-2.5 rounded-2xl bg-white/80 px-3 py-2 text-ink shadow-lg backdrop-blur-md">
                              <Swatch type="jam" size={22} />
                              <span className="min-w-0 flex-1 truncate text-xs font-semibold">Jam tangan</span>
                              <span className="whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">3 hari lagi</span>
                            </div>
                          </div>
                        )}
                        {f.key === "galeri" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-plum backdrop-blur">
                            <Sparkle className="h-2.5 w-2.5" /> Before · After
                          </span>
                        )}
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                        <h3 className="text-2xl font-semibold tracking-tight">{f.title}</h3>
                        <p className="mt-1 text-sm text-white/80">{f.text}</p>
                        <ul className="mt-4 flex flex-wrap gap-1.5">
                          {f.points.map((pt) => (
                            <li key={pt} className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                              <svg className="h-3 w-3 text-lavender" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                              </svg>
                              {pt}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Konten edukasi (pendukung) */}
            <div className="mt-10 border-t border-white/10 pt-8 sm:mt-12">
              <p className="eyebrow text-lavender/80">Plus konten edukasi</p>
              <ul className="mt-5 grid gap-3 sm:gap-4 md:grid-cols-3">
                {content.features.map((feature, i) => (
                  <li key={i} className="group flex items-center gap-4 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10 transition-colors hover:bg-white/10">
                    <span className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-plum sm:h-20 sm:w-20">
                      <Image src={feature.imageUrl} alt="" fill unoptimized={isRemote(feature.imageUrl)} sizes="80px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold leading-snug">{feature.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-white/65">{feature.description}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Cleanova Cares */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-end lg:gap-6 lg:px-10">
            <div className="lg:col-span-4 lg:pb-4">
              <p className="eyebrow text-amber-700 dark:text-amber-300">{s.cares.eyebrow}</p>
              <h2 className="display mt-4 text-4xl sm:text-5xl text-ink dark:text-white">
                {s.cares.title} <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">{s.cares.accent}</span>
              </h2>
              {s.cares.text && <p className="mt-5 max-w-sm text-stone-600 dark:text-stone-400">{s.cares.text}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-8">
              {s.cares.media.slice(0, 2).map((media, i) => (
                <div key={i} className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-lavender-soft">
                  <MediaFill media={media} alt={s.cares.title} label={s.cares.title} sizes="(max-width: 1024px) 50vw, 33vw" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tersedia Di */}
        <section id="tersedia" className="scroll-mt-20 grid md:grid-cols-2 gap-[3px] bg-ink">
          <div className="relative min-h-[520px] overflow-hidden lg:min-h-[640px]">
            <Image src={s.online.image} alt={s.online.title} fill unoptimized={isRemote(s.online.image)} sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-12 text-white">
              <p className="eyebrow text-lavender">{s.online.eyebrow}</p>
              <h2 className="display mt-3 text-4xl sm:text-5xl">{s.online.title}</h2>
              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <Link href="/shop" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-ink hover:bg-lavender transition-colors">
                  Toko Cleanova <ArrowIcon className="w-4 h-4" />
                </Link>
                <a
                  href={s.links.shopee}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm hover:border-white hover:bg-white/10 transition-colors"
                >
                  <span className="h-2 w-2 rounded-full bg-[#ee4d2d]" aria-hidden="true" />
                  Shopee
                </a>
                <a
                  href={s.links.tiktokShop}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm hover:border-white hover:bg-white/10 transition-colors"
                >
                  <TikTokIcon className="w-3.5 h-3.5" />
                  TikTok Shop
                </a>
              </div>
            </div>
          </div>

          <div className="relative min-h-[520px] overflow-hidden bg-plum lg:min-h-[640px]">
            <MediaFill media={s.offline.media} alt={s.offline.title} sizes="(max-width: 768px) 100vw, 50vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-plum-deep/90 via-plum-deep/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-12 text-white">
              <p className="eyebrow text-lavender">{s.offline.eyebrow}</p>
              <h2 className="display mt-3 text-4xl sm:text-5xl">{s.offline.title}</h2>
              <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/10 py-2 pl-2 pr-5 backdrop-blur-md">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-lavender text-plum-deep">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25s-7.5-4.108-7.5-11.25C4.5 5.25 7.821 2 12 2s7.5 3.25 7.5 8.5z" />
                  </svg>
                </span>
                <span className="text-sm"><span className="font-semibold">{s.offline.storeName}</span>{s.offline.storeArea ? ` · ${s.offline.storeArea}` : ""}</span>
              </div>
            </div>
          </div>
        </section>

        {/* CTA penutup */}
        <section className="px-4 py-20 sm:px-6 sm:py-28 lg:px-10">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-ink">
            <LazyVideo src="/media/cta-brush.mp4" poster="/media/cta-brush.jpg" className="absolute inset-0 h-full w-full object-cover opacity-60" />
            <div className="absolute inset-0 bg-gradient-to-t from-plum-deep/90 via-plum-deep/50 to-plum-deep/30" />
            <div className="relative px-6 py-20 text-center sm:px-12 sm:py-28">
              <h2>
                <span className="display block text-4xl sm:text-6xl lg:text-7xl text-white">{content.ctaTitle}</span>
                <span className="mt-2 block font-serif italic text-3xl sm:text-5xl lg:text-6xl tracking-tight text-lavender">{content.ctaSubtitle}</span>
              </h2>
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-white px-8 py-4 text-sm font-semibold text-ink hover:bg-lavender transition-colors"
                >
                  Daftar gratis sekarang
                </Link>
                <a
                  href={content.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full border border-white/30 px-8 py-4 text-sm font-semibold text-white backdrop-blur-sm hover:border-white transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  Tanya admin
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-ink text-stone-400 dark:bg-black">
        <div className="mx-auto max-w-7xl px-4 pt-16 pb-10 sm:px-6 lg:px-10">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <Wordmark className="text-lg text-white" suffix="Circle" />
              <p className="mt-6 max-w-sm text-sm leading-relaxed">
                Skincare untuk perhiasan. Pembersih plant-based yang lembut untuk emas, berlian, dan perak.
              </p>
              <div className="mt-6 flex gap-2">
                <a href={s.links.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram Cleanova" className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white hover:bg-white hover:text-ink transition-colors">
                  <InstagramIcon />
                </a>
                <a href={s.links.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok Cleanova" className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white hover:bg-white hover:text-ink transition-colors">
                  <TikTokIcon />
                </a>
                <a href={content.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp admin Cleanova" className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white hover:bg-white hover:text-ink transition-colors">
                  <WhatsAppIcon />
                </a>
              </div>
            </div>

            <nav aria-label="Belanja" className="md:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white">Belanja</p>
              <ul className="mt-5 space-y-3 text-sm">
                <li><Link href="/shop" className="hover:text-white transition-colors">Katalog</Link></li>
                <li><Link href="/shop/cart" className="hover:text-white transition-colors">Keranjang</Link></li>
                <li><a href={s.links.shopee} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Shopee</a></li>
                <li><a href={s.links.tiktokShop} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">TikTok Shop</a></li>
              </ul>
            </nav>
            <nav aria-label="Cleanova Circle" className="md:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white">Cleanova Circle</p>
              <ul className="mt-5 space-y-3 text-sm">
                <li><Link href="/register" className="hover:text-white transition-colors">Daftar gratis</Link></li>
                <li><Link href="/login" className="hover:text-white transition-colors">Masuk</Link></li>
                <li><Link href="/dashboard/videos" className="hover:text-white transition-colors">Video panduan</Link></li>
                <li><Link href="/dashboard/articles" className="hover:text-white transition-colors">Artikel</Link></li>
              </ul>
            </nav>
            <nav aria-label="Bantuan" className="md:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white">Bantuan</p>
              <ul className="mt-5 space-y-3 text-sm">
                <li><a href={content.whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">WhatsApp admin</a></li>
                <li><a href={s.links.waCollab} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Kolaborasi &amp; kerja sama</a></li>
                <li><a href="#cara-pakai" className="hover:text-white transition-colors">Cara pakai</a></li>
                <li><a href="#tersedia" className="hover:text-white transition-colors">Lokasi toko</a></li>
              </ul>
            </nav>
          </div>

          <div className="mt-16 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs sm:flex-row sm:items-center sm:justify-between">
            <p>&copy; {new Date().getFullYear()} Cleanova Circle. Semua hak dilindungi.</p>
            <p className="font-serif italic text-sm text-stone-300">Restore your sparkle, gently.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
