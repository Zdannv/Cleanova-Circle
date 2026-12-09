/**
 * Harga emas & perak untuk fitur "Harga Emas Live".
 *
 * Sumber: harga spot dunia dari gold-api.com (gratis, tanpa kunci, diperbarui real-time)
 * dikonversi ke Rupiah dengan kurs USD→IDR harian (open.er-api.com, cadangan frankfurter.dev).
 * Hasilnya harga acuan BAHAN per gram, bukan harga jual toko emas/Antam: toko menambah
 * ongkos bikin, cetak, dan margin, sedangkan harga jual kembali (buyback) biasanya lebih rendah.
 */

export const TROY_OUNCE_GRAMS = 31.1034768;

export type Grade = { key: string; label: string; purity: number; note: string };

export const GOLD_GRADES: Grade[] = [
  { key: "24k", label: "24K", purity: 0.999, note: "Logam mulia & emas batangan" },
  { key: "22k", label: "22K", purity: 0.916, note: "Perhiasan emas tua" },
  { key: "18k", label: "18K", purity: 0.75, note: "Cincin berlian & emas putih" },
  { key: "17k", label: "17K", purity: 0.7, note: "Kadar perhiasan paling umum di toko" },
  { key: "9k", label: "9K", purity: 0.375, note: "Emas muda" },
];

export const SILVER_GRADES: Grade[] = [
  { key: "999", label: "Perak 999", purity: 0.999, note: "Perak murni & batangan" },
  { key: "925", label: "Perak 925", purity: 0.925, note: "Sterling silver, untuk perhiasan" },
];

export type MetalQuote = {
  /** USD per troy ounce, logam murni. */
  goldUsdOz: number;
  silverUsdOz: number;
  usdIdr: number;
  /** Rupiah per gram logam murni (100%). */
  goldIdrGram: number;
  silverIdrGram: number;
  /** Waktu harga spot terakhir (ISO). */
  updatedAt: string;
  /** Tanggal kurs (ISO). */
  fxUpdatedAt: string;
  fxSource: string;
};

/** Rupiah per gram dari harga USD per troy ounce, untuk kadar tertentu (0–1). */
export function idrPerGram(usdPerOz: number, usdIdr: number, purity = 1): number {
  return (usdPerOz / TROY_OUNCE_GRAMS) * usdIdr * purity;
}

export type JewelryEstimate = { material: number; making: number; total: number };

/**
 * Perkiraan harga perhiasan: berat × harga bahan per gram (sesuai kadar) + ongkos bikin (%).
 * `pureIdrPerGram` adalah harga logam murni per gram.
 */
export function estimateJewelry(opts: { grams: number; purity: number; pureIdrPerGram: number; makingPct: number }): JewelryEstimate {
  const grams = Number.isFinite(opts.grams) && opts.grams > 0 ? opts.grams : 0;
  const pct = Number.isFinite(opts.makingPct) ? Math.min(Math.max(opts.makingPct, 0), 500) : 0;
  const material = grams * opts.pureIdrPerGram * opts.purity;
  const making = material * (pct / 100);
  return { material, making, total: material + making };
}

const SPOT_URL = (symbol: "XAU" | "XAG") => `https://api.gold-api.com/price/${symbol}`;

/** Batas wajar untuk menolak angka rusak dari sumber luar. */
const SANE = {
  XAU: [300, 50_000],
  XAG: [3, 1_000],
  IDR: [5_000, 60_000],
} as const;

const inRange = (n: number, [lo, hi]: readonly [number, number]) => Number.isFinite(n) && n >= lo && n <= hi;

async function getJson(url: string, revalidate: number): Promise<unknown> {
  const res = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(8000), headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.json();
}

async function spot(symbol: "XAU" | "XAG"): Promise<{ price: number; updatedAt: string }> {
  const j = (await getJson(SPOT_URL(symbol), 20)) as { price?: unknown; updatedAt?: unknown };
  const price = Number(j?.price);
  if (!inRange(price, SANE[symbol])) throw new Error(`Harga ${symbol} tidak wajar: ${String(j?.price)}`);
  const at = typeof j.updatedAt === "string" && !Number.isNaN(Date.parse(j.updatedAt)) ? j.updatedAt : new Date().toISOString();
  return { price, updatedAt: at };
}

async function usdIdr(): Promise<{ rate: number; updatedAt: string; source: string }> {
  try {
    const j = (await getJson("https://open.er-api.com/v6/latest/USD", 3600)) as { rates?: Record<string, unknown>; time_last_update_unix?: unknown };
    const rate = Number(j?.rates?.IDR);
    if (!inRange(rate, SANE.IDR)) throw new Error("Kurs IDR tidak wajar");
    const unix = Number(j.time_last_update_unix);
    return { rate, updatedAt: new Date(Number.isFinite(unix) ? unix * 1000 : Date.now()).toISOString(), source: "ExchangeRate-API" };
  } catch (err) {
    console.warn("[metal-prices] kurs utama gagal, pakai cadangan:", err);
    const j = (await getJson("https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR", 3600)) as { rates?: Record<string, unknown>; date?: unknown };
    const rate = Number(j?.rates?.IDR);
    if (!inRange(rate, SANE.IDR)) throw new Error("Kurs IDR cadangan tidak wajar");
    const date = typeof j.date === "string" && !Number.isNaN(Date.parse(j.date)) ? new Date(j.date).toISOString() : new Date().toISOString();
    return { rate, updatedAt: date, source: "Frankfurter (ECB)" };
  }
}

/** Ambil harga terbaru. Melempar error bila sumber harga tidak bisa dihubungi. */
export async function getMetalQuote(): Promise<MetalQuote> {
  const [gold, silver, fx] = await Promise.all([spot("XAU"), spot("XAG"), usdIdr()]);
  const updatedAt = Date.parse(gold.updatedAt) >= Date.parse(silver.updatedAt) ? gold.updatedAt : silver.updatedAt;
  return {
    goldUsdOz: gold.price,
    silverUsdOz: silver.price,
    usdIdr: fx.rate,
    goldIdrGram: idrPerGram(gold.price, fx.rate),
    silverIdrGram: idrPerGram(silver.price, fx.rate),
    updatedAt,
    fxUpdatedAt: fx.updatedAt,
    fxSource: fx.source,
  };
}
