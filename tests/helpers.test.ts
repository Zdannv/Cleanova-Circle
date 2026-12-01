import { describe, expect, it } from "vitest";
import { resolveWhatsappUrl } from "../lib/landing";
import { orderNumber, paymentDeadline } from "../lib/order-status";

describe("resolveWhatsappUrl", () => {
  it("memakai link wa.me yang berisi nomor", () => {
    expect(resolveWhatsappUrl("https://wa.me/6281234567890")).toBe("https://wa.me/6281234567890");
  });
  it("kembali ke nomor bawaan bila kosong atau placeholder", () => {
    const fallback = resolveWhatsappUrl("");
    expect(fallback).toMatch(/^https:\/\/wa\.me\/\d+/);
    expect(resolveWhatsappUrl("https://wa.me/")).toBe(fallback);
    expect(resolveWhatsappUrl("javascript:alert(1)")).toBe(fallback);
  });
});

describe("order-status", () => {
  it("nomor pesanan = 8 karakter terakhir, huruf besar", () => {
    expect(orderNumber("cmabcdefgh12345678")).toBe("12345678");
    expect(orderNumber("xyzabcdefghi")).toBe("BCDEFGHI");
  });
  it("batas bayar 23 jam setelah pesanan dibuat", () => {
    const created = new Date("2026-12-01T00:00:00Z");
    expect(paymentDeadline(created).toISOString()).toBe("2026-12-01T23:00:00.000Z");
  });
});
