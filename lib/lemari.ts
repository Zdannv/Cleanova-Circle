/**
 * Rak di Lemari Perhiasan. Rak ditentukan dari BENTUK barang (cincin, kalung, …),
 * dibaca dari namanya; kalau tidak ketemu, dari jenisnya (jam → laci jam, charm → gelang).
 * Jenis bahan (emas, perak, …) tetap menentukan cara & jadwal rawat seperti biasa.
 */
import type { JewelryType } from "./care";

export type ShelfKey = "kalung" | "anting" | "cincin" | "gelang" | "jam" | "lainnya";

export type Shelf = {
  key: ShelfKey;
  title: string;
  /** Kata benda untuk nama otomatis, mis. "Cincin". */
  noun: string;
  hint: string;
  /** Kata kunci (huruf kecil) yang dicari di nama barang. */
  words: string[];
};

export const SHELVES: Shelf[] = [
  { key: "kalung", title: "Gantungan kalung", noun: "Kalung", hint: "Kalung, liontin, choker", words: ["kalung", "liontin", "choker", "necklace", "pendant", "locket"] },
  { key: "anting", title: "Panel anting", noun: "Anting", hint: "Anting, giwang, ear cuff", words: ["anting", "giwang", "subang", "earring", "earrings", "ear cuff", "tindik"] },
  { key: "cincin", title: "Bantalan cincin", noun: "Cincin", hint: "Cincin kawin, tunangan, fashion", words: ["cincin", "ring", "rings"] },
  { key: "gelang", title: "Tiang gelang", noun: "Gelang", hint: "Gelang, bangle, charm", words: ["gelang", "bangle", "bracelet", "pandora"] },
  { key: "jam", title: "Laci jam tangan", noun: "Jam tangan", hint: "Jam tangan & smartwatch", words: ["jam", "watch", "arloji", "smartwatch"] },
  { key: "lainnya", title: "Rak serbaguna", noun: "", hint: "Bros, jepit, aksesori lain", words: ["bros", "brooch", "jepit", "tiara", "pin"] },
];

export const SHELF_MAP: Record<ShelfKey, Shelf> = Object.fromEntries(SHELVES.map((s) => [s.key, s])) as Record<ShelfKey, Shelf>;

/** Path SVG (viewBox 24, garis) untuk ikon tiap bentuk. */
export const SHELF_ICON: Record<ShelfKey, string> = {
  kalung: "M5 4c0 6 3 10 7 10s7-4 7-10M12 14v2.5m0 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  anting: "M12 3v3m0 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm0 4v2m0 0-3 5a3.5 3.5 0 1 0 6 0l-3-5Z",
  cincin: "M12 9.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Zm0 0L9.5 6.5 12 3.5l2.5 3L12 9.5Z",
  gelang: "M12 6c4.4 0 8 2.7 8 6s-3.6 6-8 6-8-2.7-8-6 3.6-6 8-6Zm0 2.5c-3 0-5.5 1.6-5.5 3.5S9 15.5 12 15.5s5.5-1.6 5.5-3.5S15 8.5 12 8.5Z",
  jam: "M9 3h6l.5 4M9 3l-.5 4m0 10 .5 4h6l.5-4M12 9.5v2.5l1.5 1.5M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z",
  lainnya: "M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3L12 3Zm6 11 .8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8L18 14Z",
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hasWord = (text: string, word: string) => new RegExp(`(^|[^\\p{L}])${escapeRe(word)}($|[^\\p{L}])`, "iu").test(text);

/** Rak untuk satu barang. Urutan pengecekan penting: "jam" dulu supaya "gelang jam" masuk laci jam. */
export function shelfOf(item: { name: string; type: string }): ShelfKey {
  const name = item.name.toLowerCase();
  for (const key of ["jam", "kalung", "anting", "cincin", "gelang", "lainnya"] as ShelfKey[]) {
    if (SHELF_MAP[key].words.some((w) => hasWord(name, w))) return key;
  }
  if (item.type === "jam") return "jam";
  if (item.type === "charm") return "gelang";
  return "lainnya";
}

/** Nama otomatis dari bentuk + bahan, mis. "Cincin emas". */
export function autoName(shelf: ShelfKey | null, type: JewelryType | null, materialShort: string | null): string {
  if (shelf === "jam" || type === "jam") return "Jam tangan";
  if (type === "charm") return "Gelang charm";
  const noun = shelf ? SHELF_MAP[shelf].noun : "";
  if (noun && materialShort) return `${noun} ${materialShort.toLowerCase()}`;
  if (noun) return noun;
  return materialShort ? `${materialShort} saya` : "";
}

/** Pastikan nama memuat kata bentuk rak yang dipilih (supaya barang masuk rak itu). */
export function nameForShelf(name: string, shelf: ShelfKey, type: string): string {
  const trimmed = name.trim();
  if (shelf === "lainnya" || shelfOf({ name: trimmed, type }) === shelf) return trimmed;
  const noun = SHELF_MAP[shelf].noun;
  return trimmed ? `${noun} ${trimmed}`.slice(0, 60) : noun;
}

/**
 * Foto contoh untuk barang tanpa foto, sesuai bentuk + bahan (public/media/lemari).
 * Sumber: Unsplash (Unsplash License, bebas dipakai). Fotografer: Paul Lora, FANQI,
 * Paige Johnson, Diego Castañeda, Johny Silver, Nataliia Hordiiuk, Mariano Rivas,
 * Sabrianna, David Sykes, César O'neill, Ian Talmacs, Harper Sunday, Lai Yan Chan, parisa safaei (bros).
 */
export function shelfPhoto(shelf: ShelfKey, type: string): string {
  const gold = type === "emas" || type === "lapis" || type === "imitasi";
  const file = (name: string) => `/media/lemari/${name}.jpg`;
  if (shelf === "jam" || type === "jam") return file("jam");
  switch (shelf) {
    case "kalung":
    case "anting":
      return file(`${shelf}-${type === "mutiara" ? "mutiara" : gold ? "emas" : "perak"}`);
    case "cincin":
      return file(`cincin-${type === "berlian" ? "berlian" : gold ? "emas" : "perak"}`);
    case "gelang":
      return file(type === "charm" ? "gelang-charm" : `gelang-${gold ? "emas" : "perak"}`);
    // Rak serbaguna: bros, sesuai isi raknya (bukan cincin/kalung yang bikin bingung).
    case "lainnya":
      return file(`lainnya-${type === "mutiara" ? "mutiara" : gold ? "emas" : "perak"}`);
  }
}

/** Batas jumlah barang per member (sama dengan pengecekan di server). */
export const LEMARI_CAPACITY = 40;
