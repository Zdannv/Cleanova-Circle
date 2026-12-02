import { describe, expect, it } from "vitest";
import { deliveredAt, isTrackingProblem, parseTracking, readTrackingInfo, trackingLabel } from "../lib/tracking-info";

const created = new Date("2026-12-01T00:00:00Z");
const raw = (status: string, at = "2026-12-03T11:15:00+07:00") => ({
  success: true,
  status,
  link: "https://track.example.com/x",
  history: [
    { note: "Paket diambil", updated_at: "2026-12-02T09:00:00+07:00", status: "picked" },
    { note: "Diterima Budi", updated_at: at, status },
  ],
});

describe("parseTracking", () => {
  it("mengurutkan kejadian terbaru di atas dan menyamakan penulisan status", () => {
    const t = parseTracking(raw("dropping_off"))!;
    expect(t.status).toBe("droppingoff");
    expect(t.history.map((h) => h.status)).toEqual(["droppingoff", "picked"]);
    expect(trackingLabel("dropping_off")).toBe(trackingLabel("droppingOff"));
  });
  it("menolak jawaban kosong dan link yang bukan https", () => {
    expect(parseTracking(null)).toBeNull();
    expect(parseTracking({})).toBeNull();
    expect(parseTracking({ ...raw("picked"), link: "javascript:alert(1)" })!.link).toBeNull();
  });
  it("tahan terhadap tanggal dan history yang rusak", () => {
    const t = parseTracking({ status: "picked", history: [null, { status: "picked", updated_at: "besok" }] })!;
    expect(t.history).toEqual([{ at: null, status: "picked", note: "" }]);
  });
});

describe("deliveredAt", () => {
  it("mengembalikan waktu terima untuk status delivered", () => {
    expect(deliveredAt(parseTracking(raw("delivered"))!, created)?.toISOString()).toBe("2026-12-03T04:15:00.000Z");
  });
  it("null bila belum sampai", () => {
    expect(deliveredAt(parseTracking(raw("dropping_off"))!, created)).toBeNull();
  });
  it("null bila paket sudah diterima sebelum pesanan dibuat (resi salah ketik)", () => {
    expect(deliveredAt(parseTracking(raw("delivered", "2026-11-20T10:00:00+07:00"))!, new Date("2026-12-05T00:00:00Z"))).toBeNull();
  });
});

describe("status paket", () => {
  it("menandai status bermasalah", () => {
    expect(isTrackingProblem("returnInTransit")).toBe(true);
    expect(isTrackingProblem("delivered")).toBe(false);
  });
  it("readTrackingInfo menolak bentuk yang tidak dikenal", () => {
    expect(readTrackingInfo(null)).toBeNull();
    expect(readTrackingInfo({ foo: 1 })).toBeNull();
    expect(readTrackingInfo(parseTracking(raw("picked")))?.status).toBe("picked");
  });
});
