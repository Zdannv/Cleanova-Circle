import { describe, expect, it } from "vitest";
import {
  orderToken,
  verifyOrderToken,
  passwordResetToken,
  parsePasswordResetToken,
  verifyPasswordResetToken,
  safeNextPath,
  unsubscribeToken,
  verifyUnsubscribe,
} from "../lib/sign";

describe("token lacak pesanan", () => {
  it("cocok untuk pesanan yang sama", () => {
    expect(verifyOrderToken("order-1", orderToken("order-1"))).toBe(true);
  });
  it("ditolak untuk pesanan lain atau token kosong/diubah", () => {
    const t = orderToken("order-1");
    expect(verifyOrderToken("order-2", t)).toBe(false);
    expect(verifyOrderToken("order-1", "")).toBe(false);
    expect(verifyOrderToken("order-1", null)).toBe(false);
    expect(verifyOrderToken("order-1", t.slice(0, -1) + (t.endsWith("A") ? "B" : "A"))).toBe(false);
  });
});

describe("token berhenti langganan", () => {
  it("terikat ke jenis langganan", () => {
    const t = unsubscribeToken("promo", "user-1");
    expect(verifyUnsubscribe("promo", "user-1", t)).toBe(true);
    expect(verifyUnsubscribe("care-reminder", "user-1", t)).toBe(false);
  });
});

describe("token reset password", () => {
  const user = { id: "user-1", password: "$2a$10$hashlama" };

  it("valid sebelum kedaluwarsa", () => {
    const t = passwordResetToken(user, 60_000);
    expect(parsePasswordResetToken(t)?.userId).toBe("user-1");
    expect(verifyPasswordResetToken(t, user, Date.now())).toBe(true);
  });
  it("ditolak setelah kedaluwarsa", () => {
    const t = passwordResetToken(user, 60_000);
    expect(verifyPasswordResetToken(t, user, Date.now() + 120_000)).toBe(false);
  });
  it("sekali pakai: mati begitu password berganti", () => {
    const t = passwordResetToken(user, 60_000);
    expect(verifyPasswordResetToken(t, { ...user, password: "$2a$10$hashbaru" }, Date.now())).toBe(false);
  });
  it("tidak bisa dipakai untuk akun lain", () => {
    const t = passwordResetToken(user, 60_000);
    expect(verifyPasswordResetToken(t, { ...user, id: "user-2" }, Date.now())).toBe(false);
  });
  it("token rusak tidak membuat error", () => {
    expect(parsePasswordResetToken("asal")).toBeNull();
    expect(verifyPasswordResetToken("a.b", user, Date.now())).toBe(false);
  });
});

describe("safeNextPath (redirect setelah login)", () => {
  it("menerima path internal", () => {
    expect(safeNextPath("/dashboard/lemari")).toBe("/dashboard/lemari");
    expect(safeNextPath("/shop/pesanan/abc?t=1")).toBe("/shop/pesanan/abc?t=1");
  });
  it("menerima URL penuh dari situs sendiri", () => {
    expect(safeNextPath("https://www.cleanova.id/dashboard/lemari?x=1")).toBe("/dashboard/lemari?x=1");
  });
  it("menolak situs lain dan trik open redirect", () => {
    expect(safeNextPath("https://evil.example/dashboard")).toBe("/dashboard");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("javascript:alert(1)")).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
    expect(safeNextPath(undefined, "/shop")).toBe("/shop");
  });
});
