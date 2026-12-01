import prisma from "./prisma";

export type VoucherResult =
  | { ok: true; code: string; description: string; discount: number }
  | { ok: false; error: string };

const rupiah = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const normalizeVoucherCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");

type VoucherRow = {
  code: string;
  description: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  quota: number | null;
  usedCount: number;
  membersOnly: boolean;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
};

/** Aturan voucher tanpa akses database: berlaku/tidak, lalu besar potongannya (ongkir tidak didiskon). */
export function applyVoucher(v: VoucherRow | null, subtotal: number, isMember: boolean, now = new Date()): VoucherResult {
  if (!v || !v.isActive) return { ok: false, error: "Kode voucher tidak ditemukan." };
  if (v.startsAt && v.startsAt > now) return { ok: false, error: "Voucher ini belum berlaku." };
  if (v.endsAt && v.endsAt < now) return { ok: false, error: "Voucher ini sudah berakhir." };
  if (v.quota != null && v.usedCount >= v.quota) return { ok: false, error: "Kuota voucher sudah habis." };
  if (v.membersOnly && !isMember) return { ok: false, error: "Voucher khusus member Cleanova Circle. Masuk dulu untuk memakainya." };
  if (subtotal < v.minSpend) return { ok: false, error: `Minimal belanja ${rupiah(v.minSpend)} untuk voucher ini.` };

  let discount = v.type === "PERCENT" ? Math.floor((subtotal * v.value) / 100) : v.value;
  if (v.type === "PERCENT" && v.maxDiscount) discount = Math.min(discount, v.maxDiscount);
  discount = Math.max(0, Math.min(discount, subtotal));
  if (discount === 0) return { ok: false, error: "Voucher tidak memberi potongan untuk keranjang ini." };

  return { ok: true, code: v.code, description: v.description, discount };
}

/**
 * Hitung potongan voucher dari subtotal produk.
 * Dipakai oleh API cek voucher (untuk pratinjau) dan oleh checkout (sumber kebenaran).
 */
export async function evaluateVoucher(rawCode: string, subtotal: number, userId: string | null): Promise<VoucherResult> {
  const code = normalizeVoucherCode(rawCode);
  if (!code) return { ok: false, error: "Masukkan kode voucher." };
  const v = await prisma.voucher.findUnique({ where: { code } });
  return applyVoucher(v, subtotal, !!userId);
}

export function describeVoucher(v: { type: "PERCENT" | "FIXED"; value: number; maxDiscount: number | null; minSpend: number }): string {
  const main = v.type === "PERCENT" ? `Diskon ${v.value}%${v.maxDiscount ? ` s.d. ${rupiah(v.maxDiscount)}` : ""}` : `Potongan ${rupiah(v.value)}`;
  return v.minSpend > 0 ? `${main} · min. belanja ${rupiah(v.minSpend)}` : main;
}

/** Voucher otomatis yang sedang berlaku (tanpa cek subtotal). */
async function liveAutoVouchers(userId: string | null) {
  const now = new Date();
  const list = await prisma.voucher.findMany({
    where: {
      isActive: true,
      autoApply: true,
      ...(userId ? {} : { membersOnly: false }),
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
    },
  });
  return list.filter((v) => v.quota == null || v.usedCount < v.quota);
}

/** Pilih voucher otomatis dengan potongan terbesar untuk subtotal ini. */
export async function bestAutoVoucher(subtotal: number, userId: string | null): Promise<VoucherResult | null> {
  const candidates = await liveAutoVouchers(userId);
  let best: VoucherResult | null = null;
  for (const v of candidates) {
    const r = await evaluateVoucher(v.code, subtotal, userId);
    if (r.ok && (!best || !best.ok || r.discount > best.discount)) best = r;
  }
  return best;
}

/** Info promo untuk ditampilkan: promo otomatis yang berlaku untukmu, atau keuntungan member yang bisa didapat tamu. */
export async function autoVoucherInfo(userId: string | null): Promise<{ hasAuto: boolean; myPerk: string | null; memberPerk: string | null }> {
  const all = await liveAutoVouchers("any");
  const mine = (userId ? all : all.filter((v) => !v.membersOnly)).sort((a, b) => b.value - a.value);
  const perk = !userId ? all.filter((v) => v.membersOnly).sort((a, b) => b.value - a.value)[0] : undefined;
  return { hasAuto: mine.length > 0, myPerk: mine[0] ? describeVoucher(mine[0]) : null, memberPerk: perk ? describeVoucher(perk) : null };
}
