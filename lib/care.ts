/**
 * Pengetahuan perawatan perhiasan & aksesori Cleanova — dipakai Cek Kilau, Lemari Perhiasan,
 * Galeri Kilau, dan email pengingat. Semua aturan di sini berbasis cara pakai resmi
 * Natural Jewelry Wash: rendam 3–10 menit, sikat lembut, bilas, keringkan.
 */

export type JewelryType = "perak" | "emas" | "lapis" | "berlian" | "mutiara" | "charm" | "jam" | "stainless" | "imitasi";

export type CareProfile = {
  key: JewelryType;
  label: string;
  short: string;
  /** Contoh benda, untuk membantu member memilih. */
  examples: string;
  /** Interval bersih (hari) bila dipakai setiap hari. */
  baseInterval: number;
  /** Lama rendam yang disarankan. */
  soak: string;
  avoid: string[];
  /** Kata kunci untuk mencocokkan video. */
  keywords: string[];
};

export const CARE_PROFILES: CareProfile[] = [
  {
    key: "perak",
    label: "Perak / Silver 925",
    short: "Perak",
    examples: "Cincin, liontin, gelang perak",
    baseInterval: 14,
    soak: "5–10 menit",
    avoid: ["Menyimpan perak di tempat lembap, karena oksidasi lebih cepat muncul.", "Memakai perak saat berenang di kolam berkaporit."],
    keywords: ["perak", "silver"],
  },
  {
    key: "emas",
    label: "Emas",
    short: "Emas",
    examples: "Cincin kawin, kalung, anting emas",
    baseInterval: 21,
    soak: "5–10 menit",
    avoid: ["Menyikat dengan sikat gigi berbulu kasar, karena permukaan emas bisa tergores halus.", "Memakai emas saat memakai lotion atau parfum, karena residunya bikin kusam."],
    keywords: ["emas", "gold"],
  },
  {
    key: "lapis",
    label: "Lapis emas / gold-plated",
    short: "Lapis emas",
    examples: "Perhiasan sepuh, vermeil, rose gold plated",
    baseInterval: 21,
    soak: "maksimal 3 menit",
    avoid: ["Merendam terlalu lama.", "Memakai Anti Tarnish Cloth, karena teksturnya bisa mengikis lapisan emas.", "Menggosok keras di satu titik."],
    keywords: ["lapis", "logam non mulia", "aksesori"],
  },
  {
    key: "berlian",
    label: "Berlian & batu permata",
    short: "Berlian",
    examples: "Cincin berlian, bros berbatu, anting zirkon",
    baseInterval: 14,
    soak: "10 menit",
    avoid: ["Membiarkan sabun atau lotion mengendap di balik batu, karena kilaunya tertutup.", "Membersihkan di atas wastafel terbuka, karena batu kecil bisa lepas dan hilang."],
    keywords: ["berlian", "batu", "bros", "high jewelry"],
  },
  {
    key: "mutiara",
    label: "Mutiara",
    short: "Mutiara",
    examples: "Cincin, anting, kalung mutiara",
    baseInterval: 30,
    soak: "jangan direndam, cukup dioles",
    avoid: ["Merendam mutiara, karena talinya bisa melar dan lapisannya kusam.", "Menyemprot parfum atau hairspray saat memakai mutiara.", "Menyimpan mutiara bersama perhiasan logam, karena mudah tergores."],
    keywords: ["mutiara", "pearl"],
  },
  {
    key: "charm",
    label: "Gelang charm & branded",
    short: "Gelang charm",
    examples: "Pandora, gelang charm, bangle desainer",
    baseInterval: 21,
    soak: "3–5 menit",
    avoid: [
      "Menggosok detail yang sengaja dihitamkan (oxidized) dengan Anti Tarnish Cloth, karena efek antiknya bisa hilang.",
      "Merendam charm berbahan kulit, kain, atau kayu.",
      "Menyimpan charm dalam keadaan lembap di sela-selanya.",
    ],
    keywords: ["pandora", "charm", "gelang"],
  },
  {
    key: "jam",
    label: "Jam tangan",
    short: "Jam",
    examples: "Strap rantai, jam stainless & emas",
    baseInterval: 14,
    soak: "5–10 menit, khusus strap",
    avoid: [
      "Merendam bodi jam yang tidak tahan air. Cukup lap dengan kain yang dibasahi cairan.",
      "Merendam strap kulit atau kain.",
      "Menekan tombol atau memutar crown saat jam masih basah.",
    ],
    keywords: ["jam", "strap", "watch"],
  },
  {
    key: "stainless",
    label: "Stainless & titanium",
    short: "Stainless",
    examples: "Cincin titanium, kalung & gelang stainless",
    baseInterval: 14,
    soak: "10 menit",
    avoid: ["Membiarkan keringat mengering di sela-sela rantai.", "Menggosok dengan sabun atau spons yang kasar."],
    keywords: ["stainless", "titanium"],
  },
  {
    key: "imitasi",
    label: "Fashion / imitasi",
    short: "Imitasi",
    examples: "Aksesori fashion, kuningan, tembaga",
    baseInterval: 21,
    soak: "maksimal 3 menit",
    avoid: ["Merendam terlalu lama.", "Menyimpan dalam keadaan basah, karena bisa memicu karat hijau.", "Memakai saat mandi atau berolahraga."],
    keywords: ["logam non mulia", "aksesori", "imitasi"],
  },
];

export const CARE_MAP = Object.fromEntries(CARE_PROFILES.map((p) => [p.key, p])) as Record<JewelryType, CareProfile>;

export const isJewelryType = (v: unknown): v is JewelryType => typeof v === "string" && v in CARE_MAP;

export function careLabel(type: string, short = false): string {
  const p = isJewelryType(type) ? CARE_MAP[type] : null;
  if (!p) return "Lainnya";
  return short ? p.short : p.label;
}

/* ----------------------------- Kondisi ----------------------------- */

export type Condition = "kusam" | "hitam" | "celah" | "berminyak" | "bau" | "rutin";

export const CONDITIONS: { key: Condition; label: string; hint: string; penalty: number }[] = [
  { key: "kusam", label: "Kusam", hint: "Kilaunya hilang, terlihat buram", penalty: 18 },
  { key: "hitam", label: "Menghitam", hint: "Ada noda gelap / oksidasi", penalty: 30 },
  { key: "celah", label: "Kotor di sela-sela", hint: "Daki di ukiran, rantai, atau balik batu", penalty: 20 },
  { key: "berminyak", label: "Lengket / berminyak", hint: "Bekas lotion, parfum, keringat", penalty: 14 },
  { key: "bau", label: "Bau tidak sedap", hint: "Sering di strap jam & cincin harian", penalty: 12 },
  { key: "rutin", label: "Masih bagus", hint: "Cuma ingin rawat rutin", penalty: 0 },
];

export type Frequency = "harian" | "sering" | "jarang";

export const FREQUENCIES: { key: Frequency; label: string; hint: string; factor: number; penalty: number }[] = [
  { key: "harian", label: "Setiap hari", hint: "Hampir tidak pernah dilepas", factor: 1, penalty: 8 },
  { key: "sering", label: "Beberapa kali seminggu", hint: "Dipakai bergantian", factor: 1.5, penalty: 4 },
  { key: "jarang", label: "Sesekali", hint: "Untuk acara atau kondangan", factor: 2.5, penalty: 0 },
];

export const INTERVAL_OPTIONS = [7, 14, 21, 30, 45, 60, 90];

/** Bulatkan ke pilihan interval terdekat agar jadwal mudah diingat. */
export function snapInterval(days: number): number {
  return INTERVAL_OPTIONS.reduce((best, d) => (Math.abs(d - days) < Math.abs(best - days) ? d : best), INTERVAL_OPTIONS[0]);
}

export function suggestedInterval(type: JewelryType, frequency: Frequency = "harian"): number {
  const f = FREQUENCIES.find((x) => x.key === frequency)?.factor ?? 1;
  return snapInterval(CARE_MAP[type].baseInterval * f);
}

/* ----------------------------- Diagnosa ----------------------------- */

export type Diagnosis = {
  score: number;
  level: "kritis" | "perlu" | "ringan" | "prima";
  headline: string;
  summary: string;
  steps: { title: string; text: string }[];
  avoid: string[];
  intervalDays: number;
  /** Kebutuhan produk berurutan prioritas; dicocokkan ke katalog di sisi klien. */
  needs: ProductNeed[];
};

export type ProductNeed = "pembersih" | "pembersih-kecil" | "paket-perak" | "anti-tarnish" | "sikat" | "polishing" | "cleaning-set";

export function diagnose(type: JewelryType, conditions: Condition[], frequency: Frequency): Diagnosis {
  const p = CARE_MAP[type];
  const has = (c: Condition) => conditions.includes(c);
  const freq = FREQUENCIES.find((f) => f.key === frequency)!;

  const penalty = conditions.reduce((sum, c) => sum + (CONDITIONS.find((x) => x.key === c)?.penalty ?? 0), 0) + (has("rutin") ? 0 : freq.penalty);
  const score = Math.max(12, Math.min(98, 100 - penalty));
  const level: Diagnosis["level"] = score < 45 ? "kritis" : score < 70 ? "perlu" : score < 88 ? "ringan" : "prima";

  const headline = {
    kritis: `${p.short}-mu butuh perawatan intensif`,
    perlu: `${p.short}-mu siap dikembalikan kilaunya`,
    ringan: `${p.short}-mu cukup dirawat ringan`,
    prima: `${p.short}-mu dalam kondisi prima`,
  }[level];

  const summary = {
    kritis: "Kotoran dan oksidasinya sudah menumpuk. Ikuti langkah di bawah, mungkin perlu diulang dua kali sampai kilaunya keluar.",
    perlu: "Satu sesi perawatan 10 menit biasanya cukup untuk membuatnya kinclong lagi.",
    ringan: "Perawatan singkat sudah cukup. Yang penting, jadwalnya rutin supaya kotoran tidak sempat menumpuk.",
    prima: "Pertahankan dengan perawatan rutin. Mencegah selalu lebih mudah daripada membersihkan noda yang sudah menempel.",
  }[level];

  const steps: Diagnosis["steps"] = [];
  if (type === "jam") {
    steps.push(
      { title: "Lepas & rendam strap", text: "Lepas strap logam kalau bisa, lalu rendam dengan Natural Jewelry Wash 5–10 menit. Bodi jam yang tidak tahan air jangan ikut direndam." },
      { title: "Sikat sambungan", text: "Sikat sela-sela rantai dan bagian bawah strap, tempat keringat dan daki paling banyak menumpuk." },
      { title: "Lap bodi & kaca", text: "Basahi kain dengan sedikit cairan, lap bodi, bezel, dan kaca jam dengan lembut." },
      { title: "Bilas & keringkan", text: "Bilas strap, keringkan dengan tisu sampai ke sela-sela, lalu kilapkan dengan polishing cloth sebelum dipasang lagi." }
    );
  } else if (type === "mutiara") {
    steps.push(
      { title: "Basahi sikat", text: "Celupkan sikat halus ke sedikit Natural Jewelry Wash. Mutiara tidak perlu direndam." },
      { title: "Oles perlahan", text: "Usap permukaan mutiara dan dudukannya dengan gerakan memutar yang sangat lembut." },
      { title: "Lap & angin-anginkan", text: "Seka dengan kain lembap, lalu keringkan dengan polishing cloth. Biarkan kering sempurna sebelum disimpan." }
    );
  } else {
    steps.push({
      title: "Tuang & rendam",
      text: `Tuang Natural Jewelry Wash ke tutup botol atau mangkuk kecil, lalu rendam ${p.soak}${has("hitam") || has("bau") ? (type === "lapis" || type === "imitasi" ? ". Jangan lebih lama walau nodanya membandel." : ". Untuk noda membandel, pakai waktu maksimal.") : "."}`,
    });
    steps.push({
      title: has("celah") ? "Sikat bagian celah" : "Sikat lembut",
      text: has("celah")
        ? `Fokus ke ukiran, sambungan rantai${type === "berlian" ? ", dan bagian bawah batu" : ""}${type === "stainless" ? " dan sela-sela strap" : ""}. Pakai sikat berbulu ultra-halus supaya tidak menggores.`
        : "Sikat perlahan ke satu arah untuk mengangkat kotoran yang sudah luruh.",
    });
    steps.push({ title: "Bilas", text: "Bilas di bawah air mengalir. Tutup saluran wastafel atau pakai saringan supaya perhiasan kecil tidak hanyut." });
    steps.push({
      title: "Keringkan & kilapkan",
      text:
        type === "perak" && has("hitam")
          ? "Keringkan dengan tisu, lalu gosok noda hitam yang tersisa dengan Anti Tarnish Cloth sampai perak kembali putih."
          : type === "charm"
            ? "Keringkan sampai ke sela-sela charm, lalu kilapkan dengan polishing cloth. Detail yang sengaja dihitamkan cukup dilap, jangan digosok."
            : "Keringkan dengan tisu, lalu kilapkan dengan polishing cloth microfiber.",
    });
  }
  if (has("berminyak")) steps.push({ title: "Kebiasaan baru", text: "Pakai perhiasan paling akhir, setelah lotion, parfum, dan makeup kering." });
  if (type === "perak") steps.push({ title: "Simpan kedap udara", text: "Simpan di kotak atau plastik zip supaya oksidasi tidak cepat kembali." });

  const needs: ProductNeed[] = [];
  needs.push(frequency === "jarang" ? "pembersih-kecil" : "pembersih");
  if (type === "perak") needs.push(has("hitam") ? "paket-perak" : "anti-tarnish");
  if (has("celah") || type === "berlian" || type === "stainless" || type === "jam" || type === "charm") needs.push("sikat");
  if (type === "emas" || type === "lapis" || type === "mutiara" || type === "jam" || type === "charm" || has("kusam")) needs.push("polishing");
  needs.push("cleaning-set");

  return {
    score,
    level,
    headline,
    summary,
    steps,
    avoid: p.avoid,
    intervalDays: suggestedInterval(type, frequency),
    needs: [...new Set(needs)],
  };
}

/** Kata kunci nama produk untuk tiap kebutuhan (dicocokkan case-insensitive, urutan = prioritas). */
export const NEED_MATCHERS: Record<ProductNeed, { include: string[]; exclude?: string[] }> = {
  pembersih: { include: ["jewelry wash 130"], exclude: ["paket", "promo", "gift", "set ", "box"] },
  "pembersih-kecil": { include: ["jewelry wash 60"], exclude: ["paket", "promo", "gift", "set ", "box"] },
  "paket-perak": { include: ["paket cuci silver", "paket cuci perak"] },
  "anti-tarnish": { include: ["anti tarnish"], exclude: ["paket"] },
  sikat: { include: ["brush", "sikat"], exclude: ["paket", "set"] },
  polishing: { include: ["polishing cloth"], exclude: ["set", "paket"] },
  "cleaning-set": { include: ["cleaning set"], exclude: ["paket", "gift", "box"] },
};

export function matchProducts<T extends { name: string; id: string }>(products: T[], needs: ProductNeed[], limit = 3): T[] {
  const picked: T[] = [];
  for (const need of needs) {
    const m = NEED_MATCHERS[need];
    const hit = products.find((p) => {
      const n = p.name.toLowerCase();
      return m.include.some((k) => n.includes(k)) && !(m.exclude ?? []).some((k) => n.includes(k)) && !picked.some((x) => x.id === p.id);
    });
    if (hit) picked.push(hit);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function matchVideos<T extends { title: string; description: string; categoryName?: string | null }>(
  videos: T[],
  type: JewelryType,
  conditions: Condition[],
  limit = 3
): T[] {
  const kw = CARE_MAP[type].keywords;
  const extra = conditions.includes("celah") ? ["sikat", "daki", "sela"] : [];
  const scored = videos.map((v, i) => {
    const text = `${v.title} ${v.description}`.toLowerCase();
    let s = 0;
    kw.forEach((k) => text.includes(k) && (s += 5));
    extra.forEach((k) => text.includes(k) && (s += 2));
    if (v.categoryName === "Tutorial") s += 2;
    if (v.categoryName === "Before & After") s += 1;
    return { v, s, i };
  });
  return scored
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.v);
}

/* ----------------------------- Jadwal ----------------------------- */

const DAY = 24 * 60 * 60 * 1000;

export type CareStatus = {
  dueAt: number;
  /** Hari menuju jadwal; negatif = terlambat. */
  daysLeft: number;
  /** 0–1, porsi interval yang sudah lewat. */
  progress: number;
  state: "baru" | "terlambat" | "hari-ini" | "segera" | "aman";
};

export function careStatus(item: { intervalDays: number; lastCleanedAt: string | Date | null; createdAt: string | Date }, now: number): CareStatus {
  if (!item.lastCleanedAt) {
    return { dueAt: new Date(item.createdAt).getTime(), daysLeft: 0, progress: 1, state: "baru" };
  }
  const last = new Date(item.lastCleanedAt).getTime();
  const dueAt = last + item.intervalDays * DAY;
  const daysLeft = Math.ceil((dueAt - now) / DAY);
  const progress = Math.max(0, Math.min(1, (now - last) / (item.intervalDays * DAY)));
  const state = daysLeft < 0 ? "terlambat" : daysLeft === 0 ? "hari-ini" : daysLeft <= 3 ? "segera" : "aman";
  return { dueAt, daysLeft, progress, state };
}

export function isDue(item: { intervalDays: number; lastCleanedAt: string | Date | null; createdAt: string | Date }, now: number): boolean {
  const s = careStatus(item, now);
  return s.state === "terlambat" || s.state === "hari-ini" || s.state === "baru";
}

export function statusText(s: CareStatus): string {
  switch (s.state) {
    case "baru":
      return "Belum dicatat";
    case "terlambat":
      return `Terlambat ${Math.abs(s.daysLeft)} hari`;
    case "hari-ini":
      return "Waktunya dibersihkan hari ini";
    case "segera":
      return `Bersihkan dalam ${s.daysLeft} hari`;
    default:
      return `${s.daysLeft} hari lagi`;
  }
}

export const formatDateID = (d: string | Date | number, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Date(d).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", ...opts });

/** URL foto member harus berasal dari bucket Cleanova di Supabase. */
export function isMemberPhotoUrl(url: string): boolean {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return false;
  return url.startsWith(`${base.replace(/\/$/, "")}/storage/v1/object/public/cleanova-images/members/`);
}
