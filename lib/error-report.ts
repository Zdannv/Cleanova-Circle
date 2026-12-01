import { createHash } from "crypto";
import prisma from "./prisma";
import { hitRateLimit } from "./rate-limit";
import { brandEmail, esc, sendMail } from "./mail";
import { siteUrl } from "./sign";

const HOUR = 60 * 60 * 1000;
/** Error yang sama paling banyak 1 email per 6 jam; total paling banyak 20 email per hari. */
const SAME_ERROR_WINDOW = 6 * HOUR;
const DAILY_CAP = 20;

/** Error bawaan Next yang bukan kerusakan (redirect, 404) atau sisa deploy lama — tidak perlu dilaporkan. */
function isNoise(e: Error & { digest?: string }) {
  const digest = e.digest ?? "";
  return (
    digest.startsWith("NEXT_REDIRECT") ||
    digest.startsWith("NEXT_HTTP_ERROR_FALLBACK") ||
    digest === "NEXT_NOT_FOUND" ||
    e.message.includes("Failed to find Server Action")
  );
}

type Extra = Record<string, string | number | boolean | null | undefined>;

/**
 * Laporkan error penting ke email semua admin (pemantauan sederhana tanpa layanan pihak ketiga).
 * Di lokal (`next dev`) hanya dicatat di console. Tidak pernah melempar error.
 */
export async function reportError(where: string, err: unknown, extra: Extra = {}) {
  const e = (err instanceof Error ? err : new Error(String(err))) as Error & { digest?: string };
  console.error(`[error-report] ${where}:`, e);
  if (isNoise(e)) return;
  if (process.env.NODE_ENV !== "production") return;

  try {
    const fingerprint = createHash("sha1").update(`${where}|${e.message}`).digest("hex").slice(0, 16);
    const same = await hitRateLimit(`err:${fingerprint}`, 1, SAME_ERROR_WINDOW);
    if (!same.ok) return;
    const daily = await hitRateLimit("err:daily", DAILY_CAP, 24 * HOUR);
    if (!daily.ok) return;

    const admins = await prisma.user.findMany({ where: { role: "ADMIN", email: { not: null } }, select: { email: true } });
    if (admins.length === 0) return;

    const when = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
    const rows = Object.entries({ ...extra, digest: e.digest })
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:#8a84a3;">${esc(k)}</td><td style="font-family:monospace;">${esc(String(v))}</td></tr>`)
      .join("");
    const stack = (e.stack ?? "").split("\n").slice(0, 12).join("\n");

    const html = brandEmail({
      eyebrow: "Laporan error",
      title: where,
      bodyHtml: `
        <p style="font-size:15px;line-height:1.6;color:#3b3355;"><strong>${esc(e.message || "(tanpa pesan)")}</strong></p>
        <p style="font-size:13px;color:#8a84a3;">${esc(when)} WIB · ${esc(siteUrl())}</p>
        ${rows ? `<table style="font-size:13px;margin:12px 0;">${rows}</table>` : ""}
        ${stack ? `<pre style="white-space:pre-wrap;font-size:11px;line-height:1.5;background:#f6f5fb;padding:12px;border-radius:10px;color:#3b3355;">${esc(stack)}</pre>` : ""}
        <p style="font-size:13px;color:#8a84a3;">Error yang sama tidak dikirim ulang selama 6 jam. Detail lengkap ada di log Vercel.</p>`,
    });

    await Promise.all(admins.map((a) => sendMail(a.email!, `[Error] ${where}: ${e.message.slice(0, 80)}`, html, { fromName: "Cleanova Monitor" })));
  } catch (inner) {
    console.error("[error-report] gagal mengirim laporan:", inner);
  }
}
