/** Bentuk riwayat paket yang disimpan di `Order.trackingInfo`. Tanpa akses DB, aman dipakai klien. */
export type TrackingEvent = { at: string | null; status: string; note: string };
export type TrackingInfo = { status: string; link: string | null; history: TrackingEvent[] };

/** Docs Biteship memakai dua gaya penulisan (`droppingOff` dan `dropping_off`); samakan jadi `droppingoff`. */
export const normalizeTrackingStatus = (s: unknown) => String(s ?? "").toLowerCase().replace(/[^a-z]/g, "");

const LABELS: Record<string, string> = {
  confirmed: "Pengiriman dikonfirmasi",
  allocated: "Kurir ditugaskan",
  pickingup: "Kurir menuju lokasi penjemputan",
  picked: "Paket diambil kurir",
  intransit: "Dalam perjalanan",
  droppingoff: "Diantar ke alamatmu",
  delivered: "Paket diterima",
  onhold: "Tertahan sementara",
  rejected: "Pengiriman ditolak",
  couriernotfound: "Kurir tidak tersedia",
  returnintransit: "Dalam perjalanan kembali ke pengirim",
  returned: "Kembali ke pengirim",
  cancelled: "Pengiriman dibatalkan",
  disposed: "Paket dimusnahkan",
};
export const trackingLabel = (status: string) => LABELS[normalizeTrackingStatus(status)] ?? "Pembaruan paket";

const PROBLEMS = new Set(["onhold", "rejected", "couriernotfound", "returnintransit", "returned", "cancelled", "disposed"]);
/** Status yang butuh perhatian admin/pembeli. */
export const isTrackingProblem = (status: string) => PROBLEMS.has(normalizeTrackingStatus(status));

const isoOrNull = (v: unknown) => {
  const d = typeof v === "string" ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString() : null;
};

/** Ubah jawaban API Biteship menjadi bentuk ringkas (kejadian terbaru di atas). Null bila tidak terbaca. */
export function parseTracking(raw: unknown): TrackingInfo | null {
  const data = raw as { status?: unknown; link?: unknown; history?: unknown } | null;
  if (!data || typeof data !== "object") return null;
  const list = Array.isArray(data.history) ? (data.history as Record<string, unknown>[]) : [];
  const history = list
    .filter((h) => h && typeof h === "object")
    .map((h) => ({ at: isoOrNull(h.updated_at), status: normalizeTrackingStatus(h.status), note: String(h.note ?? "").trim().slice(0, 300) }))
    .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    .slice(0, 40);
  const status = normalizeTrackingStatus(data.status) || history[0]?.status || "";
  if (!status && history.length === 0) return null;
  const link = typeof data.link === "string" && data.link.startsWith("https://") ? data.link : null;
  return { status, link, history };
}

/** Baca kembali JSON dari database (null bila bentuknya tidak dikenal). */
export function readTrackingInfo(json: unknown): TrackingInfo | null {
  const t = json as TrackingInfo | null;
  return t && typeof t === "object" && typeof t.status === "string" && Array.isArray(t.history) ? t : null;
}

/**
 * Waktu paket diterima, atau null bila belum/meragukan. Resi bisa salah ketik dan kebetulan milik
 * paket lama yang sudah sampai, jadi "diterima" sebelum pesanan dibuat tidak dianggap sah.
 */
export function deliveredAt(info: TrackingInfo, orderCreatedAt: Date): Date | null {
  if (info.status !== "delivered") return null;
  const at = info.history.find((h) => h.status === "delivered")?.at ?? info.history[0]?.at;
  if (!at) return null;
  const date = new Date(at);
  return date.getTime() > orderCreatedAt.getTime() ? date : null;
}
