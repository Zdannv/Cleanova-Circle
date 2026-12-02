import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/prisma", () => ({ default: {} }));

import { clampPage, orderWhere, parseOrderFilter } from "../lib/admin-orders";
import { memberPhotoPath } from "../lib/account";
import { reminderWindow } from "../lib/payment-reminders";
import { emailVerifyToken, verifyEmailToken } from "../lib/sign";

const HOUR = 60 * 60 * 1000;

describe("pengingat bayar", () => {
  it("setiap pesanan kebagian minimal satu dari dua cron harian (07.00–07.59 & 19.00–19.59 WIB)", () => {
    // Vercel Hobby boleh memicu kapan saja dalam jam itu, jadi jarak terjauh antar-cron 13 jam.
    const { after, before } = reminderWindow(new Date("2026-12-02T00:00:00Z"));
    expect(before.getTime() - after.getTime()).toBeGreaterThanOrEqual(13 * HOUR);
  });
  it("menyisakan minimal 2 jam untuk membayar, dan tidak menyentuh pesanan yang baru dibuat", () => {
    const now = new Date("2026-12-02T00:00:00Z");
    const { after, before } = reminderWindow(now);
    expect(now.getTime() - after.getTime()).toBe(21 * HOUR);
    expect(now.getTime() - before.getTime()).toBe(HOUR);
  });
});

describe("verifikasi email", () => {
  it("token hanya berlaku untuk akun dan alamat email yang sama", () => {
    const t = emailVerifyToken("u1", "a@contoh.id");
    expect(verifyEmailToken("u1", "a@contoh.id", t)).toBe(true);
    expect(verifyEmailToken("u1", "b@contoh.id", t)).toBe(false);
    expect(verifyEmailToken("u2", "a@contoh.id", t)).toBe(false);
    expect(verifyEmailToken("u1", "a@contoh.id", "")).toBe(false);
  });
});

describe("daftar admin", () => {
  it("parseOrderFilter hanya menerima tab yang dikenal", () => {
    expect(parseOrderFilter("TODO")).toBe("TODO");
    expect(parseOrderFilter("SHIPPED")).toBe("SHIPPED");
    expect(parseOrderFilter("toString")).toBeNull();
    expect(parseOrderFilter(undefined)).toBeNull();
  });
  it("orderWhere membuang # di depan nomor pesanan", () => {
    const w = orderWhere("ALL", " #AB12 ");
    expect(w.status).toBeUndefined();
    expect(w.OR?.[0]).toEqual({ id: { contains: "AB12", mode: "insensitive" } });
    expect(orderWhere("TODO").status).toEqual({ in: ["PAID", "PACKED"] });
  });
  it("clampPage menjepit nomor halaman", () => {
    expect(clampPage("3", 60, 25)).toBe(3);
    expect(clampPage("99", 60, 25)).toBe(3);
    expect(clampPage("-1", 60, 25)).toBe(1);
    expect(clampPage("abc", 0, 25)).toBe(1);
  });
});

describe("memberPhotoPath", () => {
  const base = "https://contoh.supabase.co/storage/v1/object/public/cleanova-images/";
  it("hanya menerima foto member di bucket Cleanova", () => {
    expect(memberPhotoPath(`${base}members/lemari/17-abc.jpg`)).toBe("members/lemari/17-abc.jpg");
    expect(memberPhotoPath(`${base}products/17-abc.jpg`)).toBeNull();
    expect(memberPhotoPath(`${base}members/../products/a.jpg`)).toBeNull();
    expect(memberPhotoPath(`${base}members/lemari/a.jpg?x=1`)).toBeNull();
    expect(memberPhotoPath("https://jahat.example/members/lemari/a.jpg")).toBeNull();
    expect(memberPhotoPath(null)).toBeNull();
  });
});
