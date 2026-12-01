// Struktur konten section landing page yang bisa diedit dari Admin → Landing Page.
// Disimpan sebagai JSON di kolom LandingPage.sections. Nilai yang belum diisi
// admin otomatis memakai DEFAULT_SECTIONS di bawah.

export type MediaRef = {
  /** URL gambar atau video (mp4/webm/mov). */
  src: string;
  /** Poster untuk video (opsional). */
  poster?: string;
};

export type LandingSections = {
  marquee: string[];
  hero: { media: MediaRef[] };
  lookbook: {
    title: string;
    accent: string;
    model: { image: string; caption: string; subcaption: string };
    tiles: { image: string; alt: string }[];
  };
  steps: {
    title: string;
    accent: string;
    badge: string;
    items: { title: string; text: string; video: string; poster: string }[];
  };
  reels: {
    eyebrow: string;
    title: string;
    accent: string;
    items: { video: string; poster: string; caption: string }[];
  };
  cares: { eyebrow: string; title: string; accent: string; text: string; media: MediaRef[] };
  online: { eyebrow: string; title: string; image: string };
  offline: { eyebrow: string; title: string; media: MediaRef; storeName: string; storeArea: string };
  links: { instagram: string; tiktok: string; tiktokShop: string; shopee: string; waCollab: string };
};

export const DEFAULT_SECTIONS: LandingSections = {
  marquee: ["Skincare untuk Perhiasan", "Plant-Based", "0% Alkohol", "0% Amonia", "Emas", "Berlian", "Perak", "Jam Tangan"],
  hero: {
    media: [
      { src: "/media/hero-silk.mp4", poster: "/media/hero-silk.jpg" },
      { src: "/media/hero-product.mp4", poster: "/media/hero-product.jpg" },
      { src: "/media/hero-brush.mp4", poster: "/media/hero-brush.jpg" },
    ],
  },
  lookbook: {
    title: "Restore your",
    accent: "sparkle.",
    model: {
      image: "/media/model-portrait.jpg",
      caption: "Good for jewelry, gentle for skin.",
      subcaption: "Plant-Based · 0% Alkohol · 0% Amonia",
    },
    tiles: [
      { image: "/media/still-silver-chain.jpg", alt: "Botol Cleanova dengan perhiasan perak" },
      { image: "/media/still-skip-monday.jpg", alt: "Cleanova dalam tas jaring, gaya editorial" },
      { image: "/media/feature-watch.jpg", alt: "Membersihkan jam tangan dengan sikat Cleanova" },
    ],
  },
  steps: {
    title: "Tiga langkah,",
    accent: "kilau kembali.",
    badge: "± 10 menit",
    items: [
      { title: "Rendam", text: "3–10 menit dalam cairan Cleanova.", video: "/media/step-rendam.mp4", poster: "/media/step-rendam.jpg" },
      { title: "Sikat lembut", text: "Angkat debu, keringat & sisa lotion.", video: "/media/step-sikat.mp4", poster: "/media/step-sikat.jpg" },
      { title: "Bilas & kilau", text: "Bilas air biasa, keringkan, selesai.", video: "/media/step-bilas.mp4", poster: "/media/step-bilas.jpg" },
    ],
  },
  reels: {
    eyebrow: "#CleanovaMoment",
    title: "Lihat",
    accent: "bukti nyatanya.",
    items: [
      { video: "/media/reel-hasil.mp4", poster: "/media/reel-hasil.jpg", caption: "OMG, ini hasilnya?" },
      { video: "/media/reel-unboxing.mp4", poster: "/media/reel-unboxing.jpg", caption: "Before & after di rumah" },
      { video: "/media/reel-plantbased.mp4", poster: "/media/reel-plantbased.jpg", caption: "Bukan cuma kulit yang perlu skincare" },
      { video: "/media/reel-tips.mp4", poster: "/media/reel-tips.jpg", caption: "Tips perhiasan tidak lengket" },
      { video: "/media/reel-flatlay.mp4", poster: "/media/reel-flatlay.jpg", caption: "Good for jewelry, gentle for skin" },
      { video: "/media/reel-event.mp4", poster: "/media/reel-event.jpg", caption: "Cleanova di event pop-up" },
    ],
  },
  cares: {
    eyebrow: "Cleanova Cares",
    title: "Setiap pembelian,",
    accent: "menanam harapan.",
    text: "Tanam mangrove bersama LindungiHutan di pesisir Semarang.",
    media: [
      { src: "/media/impact-mangrove.mp4", poster: "/media/impact-mangrove.jpg" },
      { src: "/media/impact-planted-hope.jpg", poster: "" },
    ],
  },
  online: { eyebrow: "Online", title: "Belanja dari genggaman.", image: "/media/still-skydive.jpg" },
  offline: {
    eyebrow: "Offline & Pop-up",
    title: "Ambil langsung di toko.",
    media: { src: "/media/offline-popup.mp4", poster: "/media/offline-popup.jpg" },
    storeName: "Hokky Supermarket",
    storeArea: "Pakuwon City",
  },
  links: {
    instagram: "https://www.instagram.com/cleanovaofficial/",
    tiktok: "https://www.tiktok.com/@cleanovaofficial",
    tiktokShop: "https://tr.ee/cHnKMuwuPt",
    shopee: "https://shopee.co.id/cleanova_id?categoryId=100636&entryPoint=ShopByPDP&itemId=43856905949&upstream=search",
    waCollab: "https://api.whatsapp.com/send/?phone=6281330343543&text&type=phone_number&app_absent=0",
  },
};

export function isVideoSrc(src?: string | null): boolean {
  return !!src && /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src);
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function blank<T>(value: T): T {
  if (Array.isArray(value)) return [] as T;
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, blank(v)])) as T;
  if (typeof value === "string") return "" as T;
  return value;
}

/**
 * Gabungkan data tersimpan dengan default secara aman: hanya nilai yang
 * tipenya cocok yang dipakai; string kosong dianggap "pakai default";
 * array tersimpan menggantikan default bila tidak kosong.
 */
function mergeDeep<T>(base: T, incoming: unknown): T {
  if (Array.isArray(base)) {
    if (!Array.isArray(incoming) || incoming.length === 0) return base;
    // Item tambahan (melebihi jumlah default) memakai template kosong, bukan isi default.
    const template = blank(base[0]);
    return incoming.map((item, i) => mergeDeep(base[i] ?? template, item)) as T;
  }
  if (isObject(base)) {
    if (!isObject(incoming)) return base;
    const out: Record<string, unknown> = { ...base };
    for (const key of Object.keys(base)) out[key] = mergeDeep((base as Record<string, unknown>)[key], incoming[key]);
    return out as T;
  }
  if (typeof base === "string") return (typeof incoming === "string" && incoming.trim() !== "" ? incoming : base) as T;
  if (base === undefined && typeof incoming === "string") return incoming as T;
  return base;
}

export function resolveSections(raw: unknown): LandingSections {
  return mergeDeep(DEFAULT_SECTIONS, raw);
}

/** Teks bawaan untuk kolom teks LandingPage (dipakai bila kolom kosong). */
export const DEFAULT_TEXTS = {
  heroTitle: "Solusi Kebersihan Modern",
  heroSubtitle: "untuk Barang Berharga Anda",
  shopCardTitle: "Jelajahi Produk",
  eduCardTitle: "Pelajari Tips Bersih",
  whatsappUrl: "https://wa.me/6287855310680?text=Halo%20Admin%20Cleanova,%20saya%20mau%20tanya%20seputar%20produk%20dan%20Cleanova%20Circle.",
  valueTitle: "Kenapa Cleanova",
  valueCard1Title: "Teknologi Canggih",
  valueCard2Title: "Ekosistem Lengkap",
  valueCard3Title: "Transaksi & Pengiriman Aman",
  featureSubtitle: "Cleanova Circle",
  featureTitle: "Komunitas dan Web Edukasi untuk membersihkan barang anda",
  feature1Title: "DIY Hacks & Tricks",
  feature1Description: "Rahasia merawat perak, emas, hingga berlian dengan cara yang aman.",
  feature1ImageUrl: "/media/edu-pasta-gigi.jpg",
  feature2Title: "Step-by-Step Video",
  feature2Description: "Panduan visual restorasi perhiasan kusam dari awal sampai akhir.",
  feature2ImageUrl: "/media/edu-merendam.jpg",
  feature3Title: "Product Rating & Guide",
  feature3Description: "Rekomendasi independen dan panduan pemakaian dari kurator.",
  feature3ImageUrl: "/media/edu-gia-igi.jpg",
  ctaTitle: "Mulai Merawat",
  ctaSubtitle: "Koleksi Kesayangan Anda.",
} as const;

export type LandingTextKey = keyof typeof DEFAULT_TEXTS;
export const LANDING_TEXT_KEYS = Object.keys(DEFAULT_TEXTS) as LandingTextKey[];

/** Link WhatsApp yang valid (berisi nomor). Placeholder seperti "https://wa.me/..." jatuh ke nomor bawaan. */
export function resolveWhatsappUrl(raw?: string | null): string {
  const v = (raw ?? "").trim();
  return /^https?:\/\/(wa\.me\/\d{8,}|(api|web)\.whatsapp\.com\/send\/?\?(.*&)?phone=\d{8,})/i.test(v) ? v : DEFAULT_TEXTS.whatsappUrl;
}
