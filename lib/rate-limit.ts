import prisma from "./prisma";

/**
 * Rate limit berbasis database (tabel RateLimit) — tetap berlaku walau Vercel
 * menjalankan banyak instance serverless. Mengembalikan `ok: false` bila batas terlampaui.
 */
export async function hitRateLimit(key: string, limit: number, windowMs: number): Promise<{ ok: boolean; retryAfterSec: number }> {
  const resetAt = new Date(Date.now() + windowMs);
  const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  const row = rows[0];

  // Bersihkan baris kedaluwarsa sesekali.
  if (Math.random() < 0.02) {
    prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } }).catch(() => {});
  }

  const retryAfterSec = Math.max(1, Math.ceil((new Date(row.resetAt).getTime() - Date.now()) / 1000));
  return { ok: row.count <= limit, retryAfterSec };
}

export async function clearRateLimit(key: string) {
  await prisma.rateLimit.deleteMany({ where: { key } }).catch(() => {});
}

/** IP klien dari header proxy Vercel. */
export function clientIp(h: Headers | Record<string, string | string[] | undefined> | undefined): string {
  if (!h) return "unknown";
  const get = (name: string) => {
    if (h instanceof Headers) return h.get(name);
    const v = h[name];
    return Array.isArray(v) ? v[0] : v;
  };
  return get("x-forwarded-for")?.split(",")[0].trim() || get("x-real-ip") || "unknown";
}

export const waitText = (sec: number) => (sec >= 90 ? `${Math.ceil(sec / 60)} menit` : `${sec} detik`);
