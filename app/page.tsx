import Link from "next/link";
import Image from "next/image";
import prisma from "../lib/prisma";
import Wordmark from "../components/Wordmark";
import LazyVideo from "../components/LazyVideo";
import ReelsStrip, { type Reel } from "../components/ReelsStrip";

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

const SHOPEE_URL =
  "https://shopee.co.id/cleanova_id?categoryId=100636&entryPoint=ShopByPDP&itemId=43856905949&upstream=search";
const INSTAGRAM_URL = "https://www.instagram.com/cleanovaofficial/";
const TIKTOK_URL = "https://www.tiktok.com/@cleanovaofficial";
const TIKTOK_SHOP_URL = "https://tr.ee/cHnKMuwuPt";
const WA_COLLAB_URL = "https://api.whatsapp.com/send/?phone=6281330343543&text&type=phone_number&app_absent=0";

const MARQUEE = ["Skincare untuk Perhiasan", "Plant-Based", "0% Alkohol", "0% Amonia", "Emas", "Berlian", "Perak", "Jam Tangan"];

const STEPS = [
  { title: "Rendam", text: "3–10 menit dalam cairan Cleanova.", video: "/media/step-rendam" },
  { title: "Sikat lembut", text: "Angkat debu, keringat & sisa lotion.", video: "/media/step-sikat" },
  { title: "Bilas & kilau", text: "Bilas air biasa, keringkan, selesai.", video: "/media/step-bilas" },
];

const REELS: Reel[] = [
  { src: "/media/reel-hasil.mp4", poster: "/media/reel-hasil.jpg", caption: "OMG, ini hasilnya?" },
  { src: "/media/reel-unboxing.mp4", poster: "/media/reel-unboxing.jpg", caption: "Before & after di rumah" },
  { src: "/media/reel-plantbased.mp4", poster: "/media/reel-plantbased.jpg", caption: "Bukan cuma kulit yang perlu skincare" },
  { src: "/media/reel-tips.mp4", poster: "/media/reel-tips.jpg", caption: "Tips perhiasan tidak lengket" },
  { src: "/media/reel-flatlay.mp4", poster: "/media/reel-flatlay.jpg", caption: "Good for jewelry, gentle for skin" },
  { src: "/media/reel-event.mp4", poster: "/media/reel-event.jpg", caption: "Cleanova di event pop-up" },
];

export default async function Home() {
  const [landingPage, products] = await Promise.all([
    prisma.landingPage.findUnique({ where: { id: "default" } }),
    prisma.product.findMany({
      where: { isActive: true },
      take: 4,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const content = {
    whatsappUrl: landingPage?.whatsappUrl || "https://wa.me/6287855310680?text=Halo%20Admin%20Cleanova,%20saya%20tertarik%20untuk%20mendaftar%20langganan%20web%20edukasi%20Cleanova%20Circle.",
    heroTitle: landingPage?.heroTitle || "Solusi Kebersihan Modern",
    heroSubtitle: landingPage?.heroSubtitle || "untuk Barang Berharga Anda",
    // Jika admin mengisi gambar hero di CMS, gambar itu menggantikan video tengah.
    heroImageUrl: landingPage?.heroImageUrl || "",

    eduSubtitle: landingPage?.featureSubtitle || "Cleanova Circle",
    eduTitle: landingPage?.featureTitle || "Komunitas dan Web Edukasi untuk membersihkan barang anda",
    features: [
      {
        title: landingPage?.feature1Title || "DIY Hacks & Tricks",
        description: landingPage?.feature1Description || "Rahasia merawat perak, emas, hingga berlian dengan cara yang aman.",
        imageUrl: landingPage?.feature1ImageUrl || "/media/edu-pasta-gigi.jpg",
      },
      {
        title: landingPage?.feature2Title || "Step-by-Step Video",
        description: landingPage?.feature2Description || "Panduan visual restorasi perhiasan kusam dari awal sampai akhir.",
        imageUrl: landingPage?.feature2ImageUrl || "/media/edu-merendam.jpg",
      },
      {
        title: landingPage?.feature3Title || "Product Rating & Guide",
        description: landingPage?.feature3Description || "Rekomendasi independen dan panduan pemakaian dari kurator.",
        imageUrl: landingPage?.feature3ImageUrl || "/media/edu-gia-igi.jpg",
      },
    ],

    valueTitle: landingPage?.valueTitle || "Kenapa Cleanova",
    values: [
      landingPage?.valueCard1Title || "Teknologi Canggih",
      landingPage?.valueCard2Title || "Ekosistem Lengkap",
      landingPage?.valueCard3Title || "Transaksi & Pengiriman Aman",
    ],

    shopCardTitle: landingPage?.shopCardTitle || "Jelajahi Produk",
    eduCardTitle: landingPage?.eduCardTitle || "Pelajari Tips Bersih",

    ctaTitle: landingPage?.ctaTitle || "Mulai Merawat",
    ctaSubtitle: landingPage?.ctaSubtitle || "Koleksi Kesayangan Anda.",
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
            <div className="relative hidden md:block">
              <LazyVideo eager src="/media/hero-silk.mp4" poster="/media/hero-silk.jpg" className="absolute inset-0 h-full w-full object-cover" />
            </div>
            <div className="relative">
              {content.heroImageUrl ? (
                <Image src={content.heroImageUrl} alt="Produk Cleanova" fill priority sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
              ) : (
                <LazyVideo eager src="/media/hero-product.mp4" poster="/media/hero-product.jpg" className="absolute inset-0 h-full w-full object-cover" />
              )}
            </div>
            <div className="relative hidden md:block">
              <LazyVideo eager src="/media/hero-brush.mp4" poster="/media/hero-brush.jpg" className="absolute inset-0 h-full w-full object-cover" />
            </div>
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
                {MARQUEE.map((item) => (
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
                Restore your <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">sparkle.</span>
              </h2>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-2 text-sm font-semibold text-ink dark:text-white whitespace-nowrap">
                <InstagramIcon /> @cleanovaofficial
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-2 lg:h-[720px]">
              <figure className="group relative col-span-2 aspect-[4/5] overflow-hidden rounded-2xl bg-lavender-soft lg:row-span-2 lg:aspect-auto">
                <Image src="/media/model-portrait.jpg" alt="Model memegang botol Cleanova" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover object-top transition-transform duration-[1.2s] ease-out group-hover:scale-[1.03]" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-6 sm:p-8 text-white">
                  <p className="font-serif italic text-3xl sm:text-4xl leading-tight">Good for jewelry,<br />gentle for skin.</p>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/80">Plant-Based · 0% Alkohol · 0% Amonia</p>
                </figcaption>
              </figure>
              <figure className="group relative aspect-square overflow-hidden rounded-2xl bg-lavender-soft lg:aspect-auto">
                <Image src="/media/still-silver-chain.jpg" alt="Botol Cleanova dengan perhiasan perak" fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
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
                <Image src="/media/still-skip-monday.jpg" alt="Cleanova dalam tas jaring, gaya editorial" fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
              </figure>
              <figure className="group relative aspect-square overflow-hidden rounded-2xl bg-lavender-soft lg:aspect-auto">
                <Image src="/media/feature-watch.jpg" alt="Membersihkan jam tangan dengan sikat Cleanova" fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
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
                    <Link key={product.id} href="/shop" className="group block">
                      <div className={`relative overflow-hidden rounded-2xl bg-lavender-soft dark:bg-stone-900 ${fewProducts ? "aspect-[4/5] sm:aspect-square" : "aspect-[4/5]"}`}>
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
                        <p className="font-semibold text-base sm:text-lg text-ink dark:text-white whitespace-nowrap">{formatRupiah(product.price)}</p>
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
                Tiga langkah, <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">kilau kembali.</span>
              </h2>
              <span className="rounded-full bg-lavender-soft px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-plum dark:bg-stone-800 dark:text-lavender">± 10 menit</span>
            </div>

            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0">
              <ol className="flex w-max snap-x snap-mandatory gap-3 sm:grid sm:w-auto sm:grid-cols-3 sm:gap-6">
                {STEPS.map((step, i) => (
                  <li key={step.title} className="relative w-[78vw] max-w-[360px] shrink-0 snap-start overflow-hidden rounded-2xl bg-stone-900 sm:w-auto sm:max-w-none">
                    <div className="relative aspect-[4/5]">
                      <LazyVideo src={`${step.video}.mp4`} poster={`${step.video}.jpg`} label={`Langkah ${i + 1}: ${step.title}`} className="absolute inset-0 h-full w-full object-cover" />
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
                <p className="eyebrow text-amber-700 dark:text-amber-300">#CleanovaMoment</p>
                <h2 className="display mt-4 text-4xl sm:text-5xl lg:text-6xl text-ink dark:text-white">
                  Lihat <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">bukti nyatanya.</span>
                </h2>
              </div>
              <div className="flex gap-2">
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-plum transition-colors dark:bg-white dark:text-ink">
                  <InstagramIcon /> Instagram
                </a>
                <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-3 text-sm font-semibold text-ink hover:border-ink transition-colors dark:border-stone-700 dark:text-white">
                  <TikTokIcon /> TikTok
                </a>
              </div>
            </div>
            <ReelsStrip reels={REELS} />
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
                  Gratis: tips &amp; video perawatan perhiasan.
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

            <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
              {content.features.map((feature, i) => (
                <article key={i} className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-plum">
                  <Image
                    src={feature.imageUrl}
                    alt={feature.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-plum-deep via-plum-deep/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">{feature.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/80 line-clamp-2">{feature.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Cleanova Cares */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-end lg:gap-6 lg:px-10">
            <div className="lg:col-span-4 lg:pb-4">
              <p className="eyebrow text-amber-700 dark:text-amber-300">Cleanova Cares</p>
              <h2 className="display mt-4 text-4xl sm:text-5xl text-ink dark:text-white">
                Setiap pembelian, <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">menanam harapan.</span>
              </h2>
              <p className="mt-5 max-w-sm text-stone-600 dark:text-stone-400">Tanam mangrove bersama LindungiHutan di pesisir Semarang.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-8">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-lavender-soft">
                <LazyVideo src="/media/impact-mangrove.mp4" poster="/media/impact-mangrove.jpg" label="504 pohon mangrove telah tumbuh bersama Cleanova" className="absolute inset-0 h-full w-full object-cover" />
              </div>
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-lavender-soft">
                <Image src="/media/impact-planted-hope.jpg" alt="Every purchase planted hope. Thank you, Cleanovers" fill sizes="(max-width: 1024px) 50vw, 33vw" className="object-cover" />
              </div>
            </div>
          </div>
        </section>

        {/* Tersedia Di */}
        <section id="tersedia" className="scroll-mt-20 grid md:grid-cols-2 gap-[3px] bg-ink">
          <div className="relative min-h-[520px] overflow-hidden lg:min-h-[640px]">
            <Image src="/media/still-skydive.jpg" alt="Kemasan Cleanova di langit" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-12 text-white">
              <p className="eyebrow text-lavender">Online</p>
              <h2 className="display mt-3 text-4xl sm:text-5xl">Belanja dari genggaman.</h2>
              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <Link href="/shop" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-ink hover:bg-lavender transition-colors">
                  Toko Cleanova <ArrowIcon className="w-4 h-4" />
                </Link>
                <a
                  href={SHOPEE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm hover:border-white hover:bg-white/10 transition-colors"
                >
                  <span className="h-2 w-2 rounded-full bg-[#ee4d2d]" aria-hidden="true" />
                  Shopee
                </a>
                <a
                  href={TIKTOK_SHOP_URL}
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
            <LazyVideo src="/media/offline-popup.mp4" poster="/media/offline-popup.jpg" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-plum-deep/90 via-plum-deep/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-12 text-white">
              <p className="eyebrow text-lavender">Offline &amp; Pop-up</p>
              <h2 className="display mt-3 text-4xl sm:text-5xl">Ambil langsung di toko.</h2>
              <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/10 py-2 pl-2 pr-5 backdrop-blur-md">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-lavender text-plum-deep">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25s-7.5-4.108-7.5-11.25C4.5 5.25 7.821 2 12 2s7.5 3.25 7.5 8.5z" />
                  </svg>
                </span>
                <span className="text-sm"><span className="font-semibold">Hokky Supermarket</span> · Pakuwon City</span>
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
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram Cleanova" className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white hover:bg-white hover:text-ink transition-colors">
                  <InstagramIcon />
                </a>
                <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" aria-label="TikTok Cleanova" className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white hover:bg-white hover:text-ink transition-colors">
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
                <li><a href={SHOPEE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Shopee</a></li>
                <li><a href={TIKTOK_SHOP_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">TikTok Shop</a></li>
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
                <li><a href={WA_COLLAB_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Kolaborasi &amp; kerja sama</a></li>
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
