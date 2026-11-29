import { createHmac, timingSafeEqual } from "crypto";
import { careLabel } from "./care";

/** Token berhenti-langganan pengingat; ditandatangani dengan NEXTAUTH_SECRET. */
export function unsubscribeToken(userId: string): string {
  const secret = process.env.NEXTAUTH_SECRET || "cleanova-dev-secret";
  return createHmac("sha256", secret).update(`care-reminder:${userId}`).digest("base64url").slice(0, 32);
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  if (!userId || !token) return false;
  const expected = Buffer.from(unsubscribeToken(userId));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function siteUrl(): string {
  return (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type ReminderItem = { name: string; type: string; daysLate: number };

export function careReminderEmail(opts: {
  name: string;
  items: ReminderItem[];
  unsubscribeUrl: string;
  refill?: { name: string; url: string } | null;
}): { subject: string; html: string } {
  const base = siteUrl();
  const first = opts.items[0];
  const subject =
    opts.items.length === 1 ? `Waktunya merawat ${first.name} ✨` : `${opts.items.length} perhiasanmu waktunya dirawat ✨`;

  const rows = opts.items
    .map(
      (it) => `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid #ecebf5;">
          <div style="font-size:15px;font-weight:600;color:#16131f;">${esc(it.name)}</div>
          <div style="font-size:13px;color:#6b6880;margin-top:2px;">${esc(careLabel(it.type))}</div>
        </td>
        <td style="padding:14px 0;border-bottom:1px solid #ecebf5;text-align:right;font-size:12px;font-weight:600;color:${it.daysLate > 0 ? "#be123c" : "#4a2a7a"};white-space:nowrap;">
          ${it.daysLate > 0 ? `Terlambat ${it.daysLate} hari` : "Hari ini"}
        </td>
      </tr>`
    )
    .join("");

  const html = `
  <div style="background:#f6f5fb;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e9e7f8;">
      <div style="background:#2a1748;padding:28px 32px;">
        <div style="color:#ffffff;font-size:15px;font-weight:700;letter-spacing:0.28em;">CLEANOVA <span style="font-family:Georgia,serif;font-style:italic;font-weight:400;letter-spacing:0;color:#c9c6ee;">Circle</span></div>
      </div>
      <div style="padding:32px;">
        <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#6e58b0;">Pengingat Rawat</p>
        <h1 style="margin:10px 0 0;font-size:24px;line-height:1.3;color:#16131f;">Halo ${esc(opts.name.split(" ")[0] || "Kak")}, perhiasanmu sudah waktunya dirawat.</h1>
        <p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:#4b4860;">Cukup 10 menit: <strong>rendam</strong> dengan Natural Jewelry Wash, <strong>sikat</strong> lembut, lalu <strong>bilas</strong>. Kilaunya kembali, kotoran tidak sempat menumpuk.</p>
        <table role="presentation" style="width:100%;border-collapse:collapse;margin-top:20px;">${rows}</table>
        <div style="margin-top:28px;">
          <a href="${base}/dashboard/lemari" style="display:inline-block;background:#16131f;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:14px 26px;border-radius:999px;">Tandai sudah dibersihkan</a>
        </div>
        ${
          opts.refill
            ? `<p style="margin:24px 0 0;font-size:13px;color:#6b6880;">Cairanmu tinggal sedikit? <a href="${opts.refill.url}" style="color:#4a2a7a;font-weight:600;">${esc(opts.refill.name)}</a></p>`
            : ""
        }
      </div>
      <div style="padding:20px 32px;background:#f6f5fb;font-size:12px;line-height:1.6;color:#8a879c;">
        Kamu menerima email ini karena mengaktifkan pengingat di Lemari Perhiasan Cleanova Circle.
        <a href="${opts.unsubscribeUrl}" style="color:#6e58b0;">Berhenti menerima pengingat</a>.
      </div>
    </div>
  </div>`;

  return { subject, html };
}
