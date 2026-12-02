import { createHmac, timingSafeEqual } from "crypto";

/**
 * Tanda tangan HMAC untuk link yang dikirim lewat email/WA (reset password, lacak pesanan,
 * berhenti langganan). Kuncinya NEXTAUTH_SECRET — tidak ada kunci cadangan di kode.
 */
function secret(): string {
  const s = process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("NEXTAUTH_SECRET belum diatur.");
  return s;
}

export function sign(scope: string, payload: string, length = 32): string {
  return createHmac("sha256", secret()).update(`${scope}:${payload}`).digest("base64url").slice(0, length);
}

export function verifySigned(scope: string, payload: string, token: string | null | undefined, length = 32): boolean {
  if (!payload || !token) return false;
  const expected = Buffer.from(sign(scope, payload, length));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function siteUrl(): string {
  return (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}

/* --------------------------- Lacak pesanan --------------------------- */

export const orderToken = (orderId: string) => sign("order", orderId, 24);
export const verifyOrderToken = (orderId: string, token: string | null | undefined) => verifySigned("order", orderId, token, 24);
export const orderUrl = (orderId: string) => `${siteUrl()}/shop/pesanan/${orderId}?t=${orderToken(orderId)}`;

/* ------------------------- Berhenti langganan ------------------------ */

export type UnsubscribeScope = "care-reminder" | "promo";
export const unsubscribeToken = (scope: UnsubscribeScope, userId: string) => sign(scope, userId);
export const verifyUnsubscribe = (scope: UnsubscribeScope, userId: string, token: string | null | undefined) =>
  verifySigned(scope, userId, token);
export const promoUnsubscribeUrl = (userId: string) =>
  `${siteUrl()}/promo/berhenti?u=${encodeURIComponent(userId)}&t=${unsubscribeToken("promo", userId)}`;

/* --------------------------- Reset password -------------------------- */

/** Sidik password saat ini — token otomatis hangus begitu password diganti (sekali pakai). */
const fingerprint = (passwordHash: string | null) => (passwordHash ? passwordHash.slice(-16) : "none");

export function passwordResetToken(user: { id: string; password: string | null }, ttlMs: number): string {
  const exp = Date.now() + ttlMs;
  const body = Buffer.from(`${user.id}.${exp}`).toString("base64url");
  return `${body}.${sign("reset", `${user.id}.${exp}.${fingerprint(user.password)}`)}`;
}

/** Ambil userId dari token tanpa memverifikasi (untuk lookup), lalu verifikasi dengan `verifyPasswordResetToken`. */
export function parsePasswordResetToken(token: string): { userId: string; exp: number } | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const [userId, expRaw] = Buffer.from(body, "base64url").toString().split(".");
  const exp = Number(expRaw);
  if (!userId || !Number.isFinite(exp)) return null;
  return { userId, exp };
}

export function verifyPasswordResetToken(token: string, user: { id: string; password: string | null }, now: number): boolean {
  const parsed = parsePasswordResetToken(token);
  if (!parsed || parsed.userId !== user.id || parsed.exp < now) return false;
  return verifySigned("reset", `${user.id}.${parsed.exp}.${fingerprint(user.password)}`, token.split(".")[1]);
}

export const passwordResetUrl = (token: string) => `${siteUrl()}/reset-password?token=${encodeURIComponent(token)}`;

/* -------------------------- Verifikasi email ------------------------- */

/** Terikat ke id + alamat email: link lama otomatis tidak berlaku begitu email akun diganti. */
export const emailVerifyToken = (userId: string, email: string) => sign("verify-email", `${userId}.${email}`);
export const verifyEmailToken = (userId: string, email: string, token: string | null | undefined) =>
  verifySigned("verify-email", `${userId}.${email}`, token);
export const emailVerifyUrl = (userId: string, email: string) =>
  `${siteUrl()}/verifikasi-email?u=${encodeURIComponent(userId)}&t=${emailVerifyToken(userId, email)}`;

/* --------------------------- Redirect aman --------------------------- */

/**
 * Ubah `callbackUrl` menjadi path internal yang aman untuk redirect setelah login/daftar.
 * Path relatif diterima; URL absolut hanya bila asalnya situs ini (NextAuth kadang mengirim URL penuh).
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/dashboard"): string {
  const value = (raw ?? "").trim();
  if (!value) return fallback;
  if (value.startsWith("/")) return value.startsWith("//") || value.startsWith("/\\") ? fallback : value;
  try {
    const url = new URL(value);
    if (url.origin !== new URL(siteUrl()).origin) return fallback;
    return `${url.pathname}${url.search}${url.hash}` || fallback;
  } catch {
    return fallback;
  }
}
