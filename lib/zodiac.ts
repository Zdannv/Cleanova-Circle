/**
 * Zodiak Kilau: rekomendasi perhiasan per zodiak untuk bulan tertentu.
 * Untuk hiburan. Batu zodiak memakai versi populer; tiap zodiak punya tiga "look"
 * yang bergiliran per bulan, ditambah tema bulan (musim & momen di Indonesia).
 */
import type { JewelryType } from "./care";

export type ZodiacKey =
  | "aries"
  | "taurus"
  | "gemini"
  | "cancer"
  | "leo"
  | "virgo"
  | "libra"
  | "scorpio"
  | "sagitarius"
  | "capricorn"
  | "aquarius"
  | "pisces";

export type Element = "Api" | "Tanah" | "Udara" | "Air";

export type Look = {
  piece: string;
  metal: string;
  why: string;
  /** Jenis perawatan (lib/care) yang paling relevan untuk look ini. */
  care: JewelryType;
};

export type Zodiac = {
  key: ZodiacKey;
  name: string;
  symbol: string;
  /** [bulan 1–12, tanggal] awal dan akhir. */
  start: [number, number];
  end: [number, number];
  element: Element;
  trait: string;
  stone: { name: string; color: string };
  colors: { name: string; hex: string }[];
  looks: [Look, Look, Look];
};

export const ZODIACS: Zodiac[] = [
  {
    key: "aries",
    name: "Aries",
    symbol: "♈",
    start: [3, 21],
    end: [4, 19],
    element: "Api",
    trait: "berani, spontan, suka jadi yang pertama",
    stone: { name: "Berlian", color: "#eaf3fb" },
    colors: [
      { name: "Merah", hex: "#c8323c" },
      { name: "Emas", hex: "#d4a73c" },
      { name: "Putih", hex: "#f7f5f0" },
    ],
    looks: [
      { piece: "Cincin solitaire berlian", metal: "Emas kuning", why: "Satu batu, satu fokus. Pas untuk Aries yang suka langsung ke intinya.", care: "berlian" },
      { piece: "Gelang bangle tebal", metal: "Emas kuning", why: "Tegas, kokoh, dan ikut bergerak secepat kamu.", care: "emas" },
      { piece: "Anting hoop besar", metal: "Emas kuning", why: "Bikin wajah terlihat percaya diri, bahkan dari jauh.", care: "emas" },
    ],
  },
  {
    key: "taurus",
    name: "Taurus",
    symbol: "♉",
    start: [4, 20],
    end: [5, 20],
    element: "Tanah",
    trait: "setia, tenang, suka barang berkualitas",
    stone: { name: "Zamrud", color: "#2e8b57" },
    colors: [
      { name: "Hijau zamrud", hex: "#2e8b57" },
      { name: "Merah muda", hex: "#e8a5b4" },
      { name: "Krem", hex: "#efe3cf" },
    ],
    looks: [
      { piece: "Cincin batu zamrud", metal: "Rose gold", why: "Mewah tapi kalem. Hijaunya zamrud bikin tenang, persis vibe Taurus.", care: "berlian" },
      { piece: "Kalung rantai chunky", metal: "Emas kuning", why: "Kualitas di atas kuantitas. Satu kalung bagus lebih baik dari lima yang biasa.", care: "emas" },
      { piece: "Anting mutiara klasik", metal: "Emas kuning", why: "Elegan dan tidak lekang waktu, cocok untuk yang setia pada gayanya.", care: "mutiara" },
    ],
  },
  {
    key: "gemini",
    name: "Gemini",
    symbol: "♊",
    start: [5, 21],
    end: [6, 20],
    element: "Udara",
    trait: "ceria, cepat bosan, jago ngobrol",
    stone: { name: "Mutiara", color: "#f4eee2" },
    colors: [
      { name: "Kuning", hex: "#f2c94c" },
      { name: "Biru muda", hex: "#a7c7e7" },
      { name: "Perak", hex: "#c9ccd4" },
    ],
    looks: [
      { piece: "Kalung layering 2–3 lapis", metal: "Perak", why: "Dua sisi Gemini, dua (atau tiga) kalung sekaligus.", care: "perak" },
      { piece: "Anting mismatch kiri-kanan", metal: "Perak & mutiara", why: "Beda kiri, beda kanan. Seru untuk Gemini yang gampang bosan.", care: "perak" },
      { piece: "Gelang charm", metal: "Perak", why: "Setiap charm satu cerita, dan Gemini punya banyak cerita.", care: "charm" },
    ],
  },
  {
    key: "cancer",
    name: "Cancer",
    symbol: "♋",
    start: [6, 21],
    end: [7, 22],
    element: "Air",
    trait: "penyayang, perasa, setia pada kenangan",
    stone: { name: "Batu bulan (moonstone)", color: "#dfe6ef" },
    colors: [
      { name: "Perak", hex: "#c9ccd4" },
      { name: "Putih susu", hex: "#f6f3ea" },
      { name: "Biru lembut", hex: "#b9cde3" },
    ],
    looks: [
      { piece: "Liontin locket", metal: "Perak", why: "Simpan foto orang tersayang dekat di hati. Cancer banget.", care: "perak" },
      { piece: "Cincin batu bulan", metal: "Perak", why: "Batu bulan untuk zodiak yang dinaungi bulan.", care: "perak" },
      { piece: "Kalung mutiara sederhana", metal: "Emas putih", why: "Lembut dan menenangkan, seperti caramu merawat orang lain.", care: "mutiara" },
    ],
  },
  {
    key: "leo",
    name: "Leo",
    symbol: "♌",
    start: [7, 23],
    end: [8, 22],
    element: "Api",
    trait: "hangat, percaya diri, suka jadi pusat perhatian",
    stone: { name: "Peridot", color: "#9ac64a" },
    colors: [
      { name: "Emas", hex: "#d4a73c" },
      { name: "Oranye", hex: "#e8833a" },
      { name: "Hijau peridot", hex: "#9ac64a" },
    ],
    looks: [
      { piece: "Kalung statement", metal: "Emas kuning", why: "Leo terlahir untuk jadi pusat perhatian. Biarkan kalungnya ikut bersinar.", care: "emas" },
      { piece: "Cincin cocktail besar", metal: "Emas kuning", why: "Satu cincin yang langsung mencuri panggung.", care: "berlian" },
      { piece: "Jam tangan bernuansa emas", metal: "Emas kuning", why: "Mewah, kelihatan dari jauh, dan tetap fungsional.", care: "jam" },
    ],
  },
  {
    key: "virgo",
    name: "Virgo",
    symbol: "♍",
    start: [8, 23],
    end: [9, 22],
    element: "Tanah",
    trait: "teliti, rapi, perhatian pada detail",
    stone: { name: "Safir", color: "#2f4fa2" },
    colors: [
      { name: "Krem", hex: "#efe3cf" },
      { name: "Hijau zaitun", hex: "#7a8450" },
      { name: "Biru safir", hex: "#2f4fa2" },
    ],
    looks: [
      { piece: "Anting stud safir kecil", metal: "Emas putih", why: "Detail kecil yang rapi. Tidak ramai, tapi orang yang teliti pasti sadar.", care: "berlian" },
      { piece: "Kalung tipis dengan liontin inisial", metal: "Emas kuning", why: "Minimalis, personal, dan teratur.", care: "emas" },
      { piece: "Jam tangan klasik", metal: "Rose gold", why: "Tepat waktu dan selalu rapi, seperti jadwalmu.", care: "jam" },
    ],
  },
  {
    key: "libra",
    name: "Libra",
    symbol: "♎",
    start: [9, 23],
    end: [10, 22],
    element: "Udara",
    trait: "anggun, adil, cinta keindahan",
    stone: { name: "Opal", color: "#e7dcf2" },
    colors: [
      { name: "Merah muda", hex: "#e8a5b4" },
      { name: "Biru langit", hex: "#a7c7e7" },
      { name: "Lavender", hex: "#c9c6ee" },
    ],
    looks: [
      { piece: "Anting drop simetris", metal: "Emas putih", why: "Seimbang kiri-kanan, persis Libra.", care: "emas" },
      { piece: "Cincin opal", metal: "Emas putih", why: "Warna opal berubah mengikuti cahaya, seindah selera Libra.", care: "berlian" },
      { piece: "Gelang tennis berbatu", metal: "Perak", why: "Kilaunya rata dari ujung ke ujung, anggun tanpa berlebihan.", care: "berlian" },
    ],
  },
  {
    key: "scorpio",
    name: "Scorpio",
    symbol: "♏",
    start: [10, 23],
    end: [11, 21],
    element: "Air",
    trait: "misterius, intens, setia luar biasa",
    stone: { name: "Topaz", color: "#d98c3a" },
    colors: [
      { name: "Merah marun", hex: "#7b1e2b" },
      { name: "Hitam", hex: "#1c1a29" },
      { name: "Perak", hex: "#c9ccd4" },
    ],
    looks: [
      { piece: "Cincin batu gelap", metal: "Perak", why: "Misterius dan dalam. Orang harus mendekat untuk melihat detailnya.", care: "perak" },
      { piece: "Kalung choker rantai", metal: "Perak", why: "Tegas, dekat di leher, penuh aura.", care: "perak" },
      { piece: "Ear cuff", metal: "Perak", why: "Detail tak terduga yang bikin orang penasaran.", care: "perak" },
    ],
  },
  {
    key: "sagitarius",
    name: "Sagitarius",
    symbol: "♐",
    start: [11, 22],
    end: [12, 21],
    element: "Api",
    trait: "petualang, optimis, jiwa bebas",
    stone: { name: "Pirus (turquoise)", color: "#3fb7b0" },
    colors: [
      { name: "Ungu", hex: "#6e58b0" },
      { name: "Pirus", hex: "#3fb7b0" },
      { name: "Emas", hex: "#d4a73c" },
    ],
    looks: [
      { piece: "Gelang manik pirus", metal: "Emas kuning", why: "Jiwa petualang butuh perhiasan yang santai dan berwarna.", care: "emas" },
      { piece: "Liontin kompas", metal: "Emas kuning", why: "Untuk yang selalu ingin pergi lebih jauh.", care: "emas" },
      { piece: "Cincin tumpuk tipis", metal: "Emas kuning", why: "Bisa dicampur sesuka hati, sebebas Sagitarius.", care: "emas" },
    ],
  },
  {
    key: "capricorn",
    name: "Capricorn",
    symbol: "♑",
    start: [12, 22],
    end: [1, 19],
    element: "Tanah",
    trait: "ambisius, disiplin, tahan banting",
    stone: { name: "Garnet", color: "#7b1e2b" },
    colors: [
      { name: "Cokelat", hex: "#7a5a3a" },
      { name: "Abu-abu", hex: "#8d949f" },
      { name: "Merah garnet", hex: "#7b1e2b" },
    ],
    looks: [
      { piece: "Jam tangan klasik", metal: "Stainless & emas", why: "Disiplin dan berkelas. Capricorn menghargai setiap menit.", care: "jam" },
      { piece: "Cincin signet", metal: "Emas kuning", why: "Simbol pencapaian untuk si pekerja keras.", care: "emas" },
      { piece: "Anting stud garnet", metal: "Emas kuning", why: "Merah tua yang kalem dan tidak berlebihan.", care: "berlian" },
    ],
  },
  {
    key: "aquarius",
    name: "Aquarius",
    symbol: "♒",
    start: [1, 20],
    end: [2, 18],
    element: "Udara",
    trait: "unik, idealis, berpikir beda",
    stone: { name: "Kecubung (amethyst)", color: "#8e5fb8" },
    colors: [
      { name: "Biru elektrik", hex: "#3b6fd8" },
      { name: "Ungu kecubung", hex: "#8e5fb8" },
      { name: "Perak", hex: "#c9ccd4" },
    ],
    looks: [
      { piece: "Cincin geometris", metal: "Emas putih", why: "Bentuk yang tidak biasa untuk pikiran yang tidak biasa.", care: "emas" },
      { piece: "Liontin batu kecubung", metal: "Perak", why: "Ungu kecubung, batu zodiak Aquarius.", care: "perak" },
      { piece: "Anting asimetris", metal: "Perak", why: "Unik dan sedikit nyeleneh. Sangat Aquarius.", care: "perak" },
    ],
  },
  {
    key: "pisces",
    name: "Pisces",
    symbol: "♓",
    start: [2, 19],
    end: [3, 20],
    element: "Air",
    trait: "romantis, imajinatif, penuh empati",
    stone: { name: "Aquamarine", color: "#7fc8d8" },
    colors: [
      { name: "Hijau laut", hex: "#5fb3a8" },
      { name: "Lavender", hex: "#c9c6ee" },
      { name: "Aquamarine", hex: "#7fc8d8" },
    ],
    looks: [
      { piece: "Liontin aquamarine", metal: "Perak", why: "Biru laut untuk si ikan yang penuh perasaan.", care: "perak" },
      { piece: "Anting mutiara menjuntai", metal: "Emas kuning", why: "Lembut dan dreamy, seperti isi kepalamu.", care: "mutiara" },
      { piece: "Gelang rantai halus dengan charm bulan-bintang", metal: "Perak", why: "Untuk si pemimpi yang suka menatap langit.", care: "perak" },
    ],
  },
];

export const ZODIAC_MAP: Record<ZodiacKey, Zodiac> = Object.fromEntries(ZODIACS.map((z) => [z.key, z])) as Record<ZodiacKey, Zodiac>;

export const isZodiacKey = (v: unknown): v is ZodiacKey => typeof v === "string" && v in ZODIAC_MAP;

export const MONTH_NAMES = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Rentang tanggal zodiak, mis. "21 Mar – 19 Apr". */
export const zodiacRange = (z: Zodiac) => `${z.start[1]} ${MONTH_SHORT[z.start[0] - 1]} – ${z.end[1]} ${MONTH_SHORT[z.end[0] - 1]}`;

/** Zodiak dari bulan (1–12) dan tanggal lahir. */
export function zodiacFor(month: number, day: number): Zodiac {
  const md = month * 100 + day;
  for (const z of ZODIACS) {
    const s = z.start[0] * 100 + z.start[1];
    const e = z.end[0] * 100 + z.end[1];
    if (s <= e ? md >= s && md <= e : md >= s || md <= e) return z;
  }
  return ZODIAC_MAP.capricorn;
}

/** Zodiak yang musimnya jatuh (sebagian) di bulan ini, berurutan. */
export function zodiacsInMonth(month: number): Zodiac[] {
  const before = ZODIACS.find((z) => z.end[0] === month)!;
  const after = ZODIACS.find((z) => z.start[0] === month)!;
  return [before, after];
}

export type MonthTheme = { title: string; line: string; care: string };

/** Tema tiap bulan (indeks 0 = Januari), memakai musim & momen yang umum di Indonesia. */
export const MONTH_THEMES: MonthTheme[] = [
  { title: "Lembaran baru", line: "Bulan untuk memulai kebiasaan baik, termasuk rutin merawat perhiasan.", care: "Musim hujan bikin udara lembap. Simpan perak di kantong kedap udara supaya tidak cepat kusam." },
  { title: "Bulan kasih sayang", line: "Februari penuh hadiah dan perayaan. Saatnya perhiasan tampil paling kinclong.", care: "Mau dijadikan kado? Bersihkan dulu perhiasannya supaya kilaunya maksimal saat dibuka." },
  { title: "Peralihan musim", line: "Cuaca berganti, ritme juga ikut berganti. Pilih perhiasan yang nyaman dipakai seharian.", care: "Hujan dan panas datang bergantian. Keringkan perhiasan sampai benar-benar kering sebelum disimpan." },
  { title: "Mulai kemarau", line: "Hari makin cerah dan kegiatan di luar bertambah.", care: "Sunscreen dan keringat gampang menempel. Pakai perhiasan setelah sunscreen meresap, lalu bersihkan seminggu sekali." },
  { title: "Musim libur panjang", line: "Banyak tanggal merah di bulan Mei. Waktunya jalan-jalan.", care: "Bawa perhiasan dalam kantong terpisah supaya tidak saling gores selama perjalanan." },
  { title: "Musim kondangan", line: "Undangan datang silih berganti. Satu perhiasan andalan bisa menyelamatkan banyak outfit.", care: "Semprot parfum dan hairspray dulu, pakai perhiasan paling terakhir." },
  { title: "Liburan & tahun ajaran baru", line: "Bulan transisi: liburan selesai, rutinitas dimulai lagi.", care: "Lepas perhiasan sebelum berenang di kolam berkaporit, terutama perak." },
  { title: "Bulan kemerdekaan", line: "Merah-putih di mana-mana. Paduan warna hangat dan kilau putih sedang pas.", care: "Selesai lomba dan karnaval, rendam perhiasan untuk mengangkat debu dan keringat." },
  { title: "Puncak kemarau", line: "Udara kering dan berdebu, tapi semangat sedang tinggi.", care: "Debu suka bersembunyi di sela batu. Sikat lembut bagian bawah batu supaya kilaunya keluar lagi." },
  { title: "Menjelang hujan", line: "Bulan yang pas untuk merapikan: lemari, jadwal, juga koleksi perhiasan.", care: "Cek pengait dan cakar batu sebelum musim hujan. Yang longgar, bawa ke toko perhiasan." },
  { title: "Hujan mulai rutin", line: "Hari lebih teduh, cocok untuk perhiasan yang hangat dan nyaman.", care: "Kelembapan naik. Taruh silica gel di kotak perhiasan supaya perak tidak cepat menghitam." },
  { title: "Pesta akhir tahun", line: "Liburan, Natal, dan malam tahun baru. Waktunya perhiasan paling berkilau keluar dari kotak.", care: "Bersihkan perhiasan pesta sebelum acara, lalu sekali lagi sebelum disimpan." },
];

/** Kalimat suasana per elemen, bergiliran tiap bulan. */
const ELEMENT_MOOD: Record<Element, string[]> = {
  Api: [
    "Energi Api-mu sedang tinggi. Pilih satu perhiasan berani dan biarkan dia yang bicara.",
    "Kamu bergerak cepat bulan ini. Pilih perhiasan yang kokoh dan nyaman dipakai seharian.",
    "Waktunya tampil. Warna hangat bikin auramu makin terasa.",
    "Kurangi tumpukan, perbanyak kilau. Satu benda yang bersinar sudah cukup.",
  ],
  Tanah: [
    "Kamu sedang suka yang pasti-pasti. Perhiasan klasik akan terasa paling pas.",
    "Bulan yang cocok untuk merawat koleksi lama sebelum membeli yang baru.",
    "Pilih material berkualitas. Yang awet selalu menang untuk zodiak Tanah.",
    "Tampil rapi dan tenang. Detail kecil yang bersih lebih bicara daripada yang ramai.",
  ],
  Udara: [
    "Kepalamu penuh ide. Coba mix and match, jangan takut tampil beda.",
    "Bulan yang sosial untukmu. Perhiasan yang memancing obrolan bakal jadi favorit.",
    "Coba sesuatu yang ringan dan bergerak, misalnya anting yang berayun.",
    "Seimbangkan tampilan: satu bagian ramai, bagian lain kalem.",
  ],
  Air: [
    "Perasaanmu sedang peka. Pilih perhiasan yang punya makna, bukan sekadar tren.",
    "Bulan ini enaknya tampil lembut. Kilau halus lebih cocok daripada yang mencolok.",
    "Waktunya memakai lagi perhiasan lama yang menyimpan kenangan.",
    "Intuisimu tajam. Ikuti saja perhiasan yang pertama ingin kamu pakai pagi ini.",
  ],
};

/** Elemen yang dianggap cocok (versi astrologi populer). */
const FRIENDLY: Record<Element, Element[]> = { Api: ["Api", "Udara"], Udara: ["Udara", "Api"], Tanah: ["Tanah", "Air"], Air: ["Air", "Tanah"] };

/** Hash kecil yang stabil supaya hasil sama setiap kali dibuka di bulan yang sama. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export type Reading = {
  zodiac: Zodiac;
  year: number;
  /** 1–12 */
  month: number;
  monthName: string;
  look: Look;
  theme: MonthTheme;
  mood: string;
  luckyDays: number[];
  friend: Zodiac;
};

/** Rekomendasi untuk satu zodiak di bulan tertentu (bulan 1–12). Hasilnya selalu sama untuk input yang sama. */
export function readingFor(key: ZodiacKey, year: number, month: number): Reading {
  const zodiac = ZODIAC_MAP[key];
  const zi = ZODIACS.indexOf(zodiac);
  const mi = month - 1;
  const look = zodiac.looks[(mi + zi) % zodiac.looks.length];
  const moods = ELEMENT_MOOD[zodiac.element];
  const mood = moods[(mi + Math.floor(zi / 4)) % moods.length];

  const total = daysInMonth(year, month);
  const seed = hash(`${key}-${year}-${month}`);
  const days = new Set<number>();
  for (let i = 0; days.size < 3 && i < 50; i++) days.add(((seed >>> (i % 24)) + i * 7919) % total + 1);
  const luckyDays = [...days].sort((a, b) => a - b);

  const friends = ZODIACS.filter((z) => z.key !== key && FRIENDLY[zodiac.element].includes(z.element));
  const friend = friends[(seed + mi) % friends.length];

  return { zodiac, year, month, monthName: MONTH_NAMES[mi], look, theme: MONTH_THEMES[mi], mood, luckyDays, friend };
}

/** Tahun & bulan (1–12) saat ini di WIB. */
export function jakartaYearMonth(now: number): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** Bulan berikutnya. */
export const nextMonth = (year: number, month: number) => (month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 });
