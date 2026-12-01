import { describe, expect, it, vi } from "vitest";

// applyVoucher tidak menyentuh database; prisma dimock supaya modul bisa dimuat tanpa koneksi.
vi.mock("../lib/prisma", () => ({ default: {} }));
const { applyVoucher, normalizeVoucherCode } = await import("../lib/voucher");

const base = {
  code: "HEMAT10",
  description: "Diskon 10%",
  type: "PERCENT" as const,
  value: 10,
  minSpend: 0,
  maxDiscount: null,
  quota: null,
  usedCount: 0,
  membersOnly: false,
  isActive: true,
  startsAt: null,
  endsAt: null,
};
const now = new Date("2026-12-01T10:00:00Z");

describe("applyVoucher", () => {
  it("persen dari subtotal, dibulatkan ke bawah", () => {
    expect(applyVoucher(base, 99_999, false, now)).toMatchObject({ ok: true, discount: 9_999 });
  });
  it("persen dibatasi maxDiscount", () => {
    expect(applyVoucher({ ...base, value: 50, maxDiscount: 20_000 }, 100_000, false, now)).toMatchObject({ ok: true, discount: 20_000 });
  });
  it("potongan tetap tidak melebihi subtotal", () => {
    expect(applyVoucher({ ...base, type: "FIXED", value: 50_000 }, 30_000, false, now)).toMatchObject({ ok: true, discount: 30_000 });
  });
  it("menolak voucher nonaktif, belum mulai, berakhir, atau kuota habis", () => {
    expect(applyVoucher(null, 100_000, false, now).ok).toBe(false);
    expect(applyVoucher({ ...base, isActive: false }, 100_000, false, now).ok).toBe(false);
    expect(applyVoucher({ ...base, startsAt: new Date("2026-12-02") }, 100_000, false, now).ok).toBe(false);
    expect(applyVoucher({ ...base, endsAt: new Date("2026-11-30") }, 100_000, false, now).ok).toBe(false);
    expect(applyVoucher({ ...base, quota: 5, usedCount: 5 }, 100_000, false, now).ok).toBe(false);
  });
  it("voucher member hanya untuk yang login", () => {
    expect(applyVoucher({ ...base, membersOnly: true }, 100_000, false, now).ok).toBe(false);
    expect(applyVoucher({ ...base, membersOnly: true }, 100_000, true, now).ok).toBe(true);
  });
  it("minimal belanja", () => {
    const r = applyVoucher({ ...base, minSpend: 150_000 }, 100_000, false, now);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Minimal belanja/);
  });
  it("potongan nol dianggap tidak berlaku", () => {
    expect(applyVoucher({ ...base, value: 1 }, 50, false, now).ok).toBe(false);
  });
});

describe("normalizeVoucherCode", () => {
  it("huruf besar tanpa spasi", () => {
    expect(normalizeVoucherCode("  circle 10 ")).toBe("CIRCLE10");
  });
});
