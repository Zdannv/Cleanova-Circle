import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  user: { findMany: vi.fn() },
  notification: { createMany: vi.fn() },
  sendMail: vi.fn(),
  hit: vi.fn(),
}));
vi.mock("../lib/prisma", () => ({ default: { user: m.user, notification: m.notification } }));
vi.mock("../lib/mail", () => ({ sendMail: m.sendMail, brandEmail: (o: { bodyHtml: string }) => o.bodyHtml, esc: (s: string) => s.replace(/</g, "&lt;") }));
vi.mock("../lib/rate-limit", () => ({ hitRateLimit: m.hit, clientIp: () => "1.2.3.4", waitText: (s: number) => `${s} detik` }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

import { TROY_OUNCE_GRAMS, estimateJewelry, idrPerGram } from "../lib/metal-prices";
import { ZODIACS, readingFor, zodiacFor, zodiacsInMonth } from "../lib/zodiac";
import { CollabSchema, normalizePhoneID } from "../lib/collab";
import { submitCollab } from "../app/actions/collab";
import { autoName, nameForShelf, shelfOf, shelfPhoto } from "../lib/lemari";
import { existsSync } from "node:fs";

describe("harga logam", () => {
  it("mengubah USD/troy ons ke Rupiah/gram sesuai kadar", () => {
    expect(idrPerGram(TROY_OUNCE_GRAMS * 100, 10_000)).toBeCloseTo(1_000_000);
    expect(idrPerGram(TROY_OUNCE_GRAMS * 100, 10_000, 0.75)).toBeCloseTo(750_000);
  });
  it("menghitung perkiraan perhiasan + ongkos bikin", () => {
    expect(estimateJewelry({ grams: 2, purity: 0.75, pureIdrPerGram: 1_000_000, makingPct: 10 })).toEqual({ material: 1_500_000, making: 150_000, total: 1_650_000 });
  });
  it("mengabaikan berat tidak valid dan membatasi ongkos bikin", () => {
    expect(estimateJewelry({ grams: NaN, purity: 1, pureIdrPerGram: 1, makingPct: 10 }).total).toBe(0);
    expect(estimateJewelry({ grams: 1, purity: 1, pureIdrPerGram: 100, makingPct: 900 }).making).toBe(500);
  });
});

describe("zodiak", () => {
  it("menentukan zodiak di batas tanggal", () => {
    expect(zodiacFor(3, 20).key).toBe("pisces");
    expect(zodiacFor(3, 21).key).toBe("aries");
    expect(zodiacFor(12, 21).key).toBe("sagitarius");
    expect(zodiacFor(12, 22).key).toBe("capricorn");
    expect(zodiacFor(1, 19).key).toBe("capricorn");
    expect(zodiacFor(1, 20).key).toBe("aquarius");
  });
  it("setiap tanggal dalam setahun punya tepat satu zodiak", () => {
    for (let mo = 1; mo <= 12; mo++) {
      for (let d = 1; d <= new Date(Date.UTC(2024, mo, 0)).getUTCDate(); d++) expect(ZODIACS).toContain(zodiacFor(mo, d));
    }
  });
  it("menampilkan dua musim zodiak per bulan", () => {
    expect(zodiacsInMonth(12).map((z) => z.key)).toEqual(["sagitarius", "capricorn"]);
    expect(zodiacsInMonth(1).map((z) => z.key)).toEqual(["capricorn", "aquarius"]);
  });
  it("hasilnya stabil, tanggal kilau valid, dan look berganti tiap bulan", () => {
    for (const z of ZODIACS) {
      const looks = new Set<string>();
      for (let mo = 1; mo <= 12; mo++) {
        const r = readingFor(z.key, 2027, mo);
        expect(readingFor(z.key, 2027, mo)).toEqual(r);
        const max = new Date(Date.UTC(2027, mo, 0)).getUTCDate();
        expect(new Set(r.luckyDays).size).toBe(3);
        for (const d of r.luckyDays) expect(d >= 1 && d <= max).toBe(true);
        expect(r.friend.key).not.toBe(z.key);
        looks.add(r.look.piece);
      }
      expect(looks.size).toBe(3);
    }
  });
});

describe("form kolaborasi", () => {
  const valid = { type: "reseller", name: "  Uji  Coba ", email: "Uji@Contoh.ID", phone: "0812-3456-7890", message: "Saya ingin jadi reseller Cleanova untuk area Surabaya." };

  it("menormalkan nomor WhatsApp", () => {
    expect(normalizePhoneID("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhoneID("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizePhoneID("81234567890")).toBe("6281234567890");
    expect(normalizePhoneID("12345")).toBeNull();
  });
  it("membersihkan isian yang valid", () => {
    const d = CollabSchema.parse(valid);
    expect(d).toMatchObject({ name: "Uji Coba", email: "uji@contoh.id", phone: "6281234567890", company: "" });
  });

  beforeEach(() => {
    vi.resetAllMocks();
    m.hit.mockResolvedValue({ ok: true, retryAfterSec: 0 });
    m.user.findMany.mockResolvedValue([{ id: "a1", email: "admin@contoh.id" }]);
    m.notification.createMany.mockResolvedValue({ count: 1 });
    m.sendMail.mockResolvedValue({ success: true });
  });

  it("menolak isian kurang dengan pesan per kolom", async () => {
    const res = await submitCollab({ ...valid, type: "", message: "pendek" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(Object.keys(res.fieldErrors ?? {})).toEqual(expect.arrayContaining(["type", "message"]));
    expect(m.notification.createMany).not.toHaveBeenCalled();
  });
  it("mengabari admin lewat notifikasi dan email (Reply-To ke pengirim)", async () => {
    const res = await submitCollab({ ...valid, message: "Halo <b>admin</b>, saya ingin jadi reseller Cleanova." });
    expect(res).toEqual({ ok: true });
    const n = m.notification.createMany.mock.calls[0][0].data[0];
    expect(n).toMatchObject({ userId: "a1", type: "admin-collab", title: "Kolaborasi baru: Reseller / agen" });
    expect(n.href).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
    const [to, subject, html, opts] = m.sendMail.mock.calls[0];
    expect(to).toBe("admin@contoh.id");
    expect(subject).toContain("Uji Coba");
    expect(html).not.toContain("<b>admin</b>");
    expect(opts.headers).toEqual({ "Reply-To": "uji@contoh.id" });
  });
  it("diam-diam mengabaikan bot (honeypot terisi)", async () => {
    expect(await submitCollab({ ...valid, website: "spam.example" })).toEqual({ ok: true });
    expect(m.notification.createMany).not.toHaveBeenCalled();
    expect(m.hit).not.toHaveBeenCalled();
  });
  it("membatasi pengiriman berulang", async () => {
    m.hit.mockResolvedValueOnce({ ok: false, retryAfterSec: 120 });
    const res = await submitCollab(valid);
    expect(res.ok).toBe(false);
    expect(m.notification.createMany).not.toHaveBeenCalled();
  });
});

describe("rak lemari", () => {
  it("menaruh barang di rak sesuai bentuk dari namanya", () => {
    expect(shelfOf({ name: "Kalung emas dari Ibu", type: "emas" })).toBe("kalung");
    expect(shelfOf({ name: "Giwang mutiara", type: "mutiara" })).toBe("anting");
    expect(shelfOf({ name: "Cincin kawin", type: "emas" })).toBe("cincin");
    expect(shelfOf({ name: "Bangle perak", type: "perak" })).toBe("gelang");
    expect(shelfOf({ name: "Gelang jam kulit", type: "jam" })).toBe("jam");
    // Kata di dalam kata lain tidak dihitung ("Ringan" bukan "ring").
    expect(shelfOf({ name: "Ringan sehari-hari", type: "perak" })).toBe("lainnya");
  });

  it("memakai jenis bahan bila nama tidak menyebut bentuk", () => {
    expect(shelfOf({ name: "Hadiah ultah", type: "jam" })).toBe("jam");
    expect(shelfOf({ name: "Charm Pandora", type: "charm" })).toBe("gelang");
    expect(shelfOf({ name: "Perak saya", type: "perak" })).toBe("lainnya");
  });

  it("membuat nama otomatis dan memastikan barang masuk rak yang dipilih", () => {
    expect(autoName("cincin", "emas", "Emas")).toBe("Cincin emas");
    expect(autoName("kalung", null, null)).toBe("Kalung");
    expect(autoName("gelang", "charm", "Gelang charm")).toBe("Gelang charm");
    expect(autoName(null, "jam", "Jam")).toBe("Jam tangan");
    expect(nameForShelf("Hadiah dari Ibu", "cincin", "emas")).toBe("Cincin Hadiah dari Ibu");
    expect(nameForShelf("Cincin tunangan", "cincin", "berlian")).toBe("Cincin tunangan");
    expect(nameForShelf("Bros kupu-kupu", "lainnya", "stainless")).toBe("Bros kupu-kupu");
    for (const [name, shelf] of [["Hadiah", "kalung"], ["Favorit", "anting"], ["Dari Ayah", "gelang"]] as const) {
      expect(shelfOf({ name: nameForShelf(name, shelf, "emas"), type: "emas" })).toBe(shelf);
    }
  });
});

describe("foto contoh lemari", () => {
  it("memilih foto sesuai bentuk dan bahan, dan filenya ada", () => {
    expect(shelfPhoto("cincin", "berlian")).toBe("/media/lemari/cincin-berlian.jpg");
    expect(shelfPhoto("kalung", "lapis")).toBe("/media/lemari/kalung-emas.jpg");
    expect(shelfPhoto("anting", "mutiara")).toBe("/media/lemari/anting-mutiara.jpg");
    expect(shelfPhoto("gelang", "charm")).toBe("/media/lemari/gelang-charm.jpg");
    expect(shelfPhoto("lainnya", "jam")).toBe("/media/lemari/jam.jpg");
    expect(shelfPhoto("lainnya", "perak")).toBe("/media/lemari/lainnya-perak.jpg");
    expect(shelfPhoto("lainnya", "lapis")).toBe("/media/lemari/lainnya-emas.jpg");
    const types = ["perak", "emas", "lapis", "berlian", "mutiara", "charm", "jam", "stainless", "imitasi"];
    for (const shelf of ["kalung", "anting", "cincin", "gelang", "jam", "lainnya"] as const)
      for (const t of types) {
        const src = shelfPhoto(shelf, t);
        expect(src && existsSync(`public${src}`)).toBeTruthy();
      }
  });
});
