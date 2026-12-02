import nodemailer from "nodemailer";
import { orderUrl, siteUrl } from "./sign";

/**
 * Utility email terpusat (Nodemailer + Gmail SMTP): transaksi shop, akun, dan broadcast.
 * Semua template memakai satu tata letak bergaya brand (plum/lavender).
 */

let cachedTransporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (cachedTransporter) return cachedTransporter;
  cachedTransporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return cachedTransporter;
}

const formatRupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type SendResult = { success: boolean; messageId?: string; error?: unknown };

/**
 * Low-level helper — kirim email HTML. Tidak melempar error (best-effort),
 * supaya kegagalan email tidak menggagalkan transaksi/aksi utama.
 */
export async function sendMail(
  to: string,
  subject: string,
  html: string,
  opts: { fromName?: string; headers?: Record<string, string> } = {}
): Promise<SendResult> {
  if (!to) {
    console.warn("[mail] dilewati: alamat email kosong.");
    return { success: false, error: "no recipient" };
  }
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn("[mail] dilewati: SMTP_USER/SMTP_PASS belum diset.");
    return { success: false, error: "smtp not configured" };
  }

  try {
    const info = await getTransporter().sendMail({
      from: `"${opts.fromName ?? "Cleanova Shop"}" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      headers: opts.headers,
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("[mail] gagal mengirim:", error);
    return { success: false, error };
  }
}

/* ----------------------- Tata letak ----------------------- */

const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:#16131f;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:14px 26px;border-radius:999px;">${label}</a>`;

/** Kerangka email brand. `bodyHtml` sudah harus aman (input pengguna di-escape oleh pemanggil). */
export function brandEmail(opts: {
  brand?: "Shop" | "Circle";
  eyebrow: string;
  title: string;
  bodyHtml: string;
  cta?: { href: string; label: string };
  footerHtml?: string;
}): string {
  return `
  <div style="background:#f6f5fb;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e9e7f8;">
      <div style="background:#2a1748;padding:28px 32px;">
        <div style="color:#ffffff;font-size:15px;font-weight:700;letter-spacing:0.28em;">CLEANOVA <span style="font-family:Georgia,serif;font-style:italic;font-weight:400;letter-spacing:0;color:#c9c6ee;">${opts.brand ?? "Shop"}</span></div>
      </div>
      <div style="padding:32px;color:#4b4860;font-size:15px;line-height:1.6;">
        <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#6e58b0;">${opts.eyebrow}</p>
        <h1 style="margin:10px 0 0;font-size:24px;line-height:1.3;color:#16131f;">${opts.title}</h1>
        ${opts.bodyHtml}
        ${opts.cta ? `<div style="margin-top:28px;">${button(opts.cta.href, opts.cta.label)}</div>` : ""}
      </div>
      <div style="padding:20px 32px;background:#f6f5fb;font-size:12px;line-height:1.6;color:#8a879c;">
        ${opts.footerHtml ?? `Butuh bantuan? Balas email ini atau hubungi kami lewat <a href="${siteUrl()}/kontak" style="color:#6e58b0;">halaman kontak</a>.`}
        <br />&copy; ${new Date().getFullYear()} Cleanova
      </div>
    </div>
  </div>`;
}

const panel = (label: string, valueHtml: string) => `
  <div style="background:#f6f5fb;border-radius:14px;padding:14px 16px;margin-top:16px;">
    <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#6e58b0;">${label}</div>
    <div style="margin-top:6px;font-size:14px;color:#16131f;line-height:1.5;">${valueHtml}</div>
  </div>`;

/* ----------------------- Shop ----------------------- */

export type InvoiceItem = { name: string; price: number; quantity: number };

export type InvoiceData = {
  orderId: string;
  customerName: string;
  items: InvoiceItem[];
  totalAmount: number;
  shippingCost?: number;
  discountAmount?: number;
  voucherCode?: string | null;
  shippingAddress?: string;
};

const shortId = (id: string) => id.slice(-8).toUpperCase();

/** Email invoice — dikirim saat pembayaran lunas. */
export async function sendInvoiceEmail(to: string, data: InvoiceData): Promise<SendResult> {
  const row = (label: string, value: string, strong = false) => `
    <tr>
      <td style="padding:8px 0;font-size:14px;color:${strong ? "#16131f" : "#6b6880"};${strong ? "font-weight:700;" : ""}">${label}</td>
      <td style="padding:8px 0;font-size:14px;text-align:right;color:#16131f;${strong ? "font-weight:700;font-size:16px;" : ""}">${value}</td>
    </tr>`;

  const items = data.items
    .map(
      (it) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #ecebf5;font-size:14px;color:#16131f;">${esc(it.name)} <span style="color:#8a879c;">× ${it.quantity}</span></td>
        <td style="padding:12px 0;border-bottom:1px solid #ecebf5;font-size:14px;text-align:right;color:#16131f;white-space:nowrap;">${formatRupiah(it.price * it.quantity)}</td>
      </tr>`
    )
    .join("");
  const subtotal = data.items.reduce((a, it) => a + it.price * it.quantity, 0);

  const bodyHtml = `
    <p style="margin:12px 0 0;">Halo <strong>${esc(data.customerName)}</strong>, pembayaranmu sudah kami terima. Pesanan langsung masuk tahap <strong>dikemas</strong>.</p>
    <table role="presentation" style="width:100%;border-collapse:collapse;margin-top:20px;">${items}</table>
    <table role="presentation" style="width:100%;border-collapse:collapse;margin-top:8px;">
      ${row("Subtotal", formatRupiah(subtotal))}
      ${data.discountAmount ? row(`Voucher${data.voucherCode ? ` ${esc(data.voucherCode)}` : ""}`, `−${formatRupiah(data.discountAmount)}`) : ""}
      ${data.shippingCost ? row("Ongkir", formatRupiah(data.shippingCost)) : ""}
      ${row("Total dibayar", formatRupiah(data.totalAmount), true)}
    </table>
    ${data.shippingAddress ? panel("Dikirim ke", esc(data.shippingAddress)) : ""}
    ${panel("Nomor pesanan", `<span style="font-family:monospace;">#${shortId(data.orderId)}</span>`)}`;

  return sendMail(
    to,
    `Pembayaran diterima — pesanan #${shortId(data.orderId)}`,
    brandEmail({ eyebrow: "Invoice", title: "Terima kasih, pesananmu sedang kami siapkan.", bodyHtml, cta: { href: orderUrl(data.orderId), label: "Lihat status pesanan" } })
  );
}

type StatusKind = "PACKED" | "SHIPPED" | "COMPLETED";

const STATUS_TEMPLATES: Record<StatusKind, { subject: string; eyebrow: string; title: string; message: string }> = {
  PACKED: {
    subject: "Pesananmu sedang dikemas",
    eyebrow: "Dikemas",
    title: "Pesananmu sedang dikemas.",
    message: "Kami sedang menyiapkan pesananmu dengan hati-hati. Nomor resi akan kami kirim begitu paket diserahkan ke kurir.",
  },
  SHIPPED: {
    subject: "Pesananmu dalam perjalanan",
    eyebrow: "Dikirim",
    title: "Paketmu sudah dalam perjalanan.",
    message: "Pesanan sudah kami serahkan ke kurir. Lacak perjalanannya dengan nomor resi di bawah.",
  },
  COMPLETED: {
    subject: "Pesananmu sudah sampai",
    eyebrow: "Selesai",
    title: "Pesananmu sudah sampai. Selamat merawat!",
    message: "Terima kasih sudah berbelanja di Cleanova. Ada kendala dengan paketmu? Lihat kebijakan pengembalian atau hubungi kami.",
  },
};

/** Email update status fulfillment (PACKED / SHIPPED / COMPLETED). */
export async function sendOrderStatusEmail(
  to: string,
  status: StatusKind,
  opts: { orderId: string; customerName: string; trackingNumber?: string | null; courier?: string | null }
): Promise<SendResult> {
  const tpl = STATUS_TEMPLATES[status];
  const tracking =
    status === "SHIPPED" && opts.trackingNumber
      ? panel(
          `Nomor resi${opts.courier ? ` · ${esc(opts.courier.toUpperCase())}` : ""}`,
          `<span style="font-family:monospace;font-size:18px;font-weight:700;letter-spacing:1px;">${esc(opts.trackingNumber)}</span>`
        )
      : "";

  const bodyHtml = `
    <p style="margin:12px 0 0;">Halo <strong>${esc(opts.customerName)}</strong>, ${tpl.message}</p>
    ${tracking}
    ${panel("Nomor pesanan", `<span style="font-family:monospace;">#${shortId(opts.orderId)}</span>`)}`;

  return sendMail(
    to,
    `${tpl.subject} — #${shortId(opts.orderId)}`,
    brandEmail({ eyebrow: tpl.eyebrow, title: tpl.title, bodyHtml, cta: { href: orderUrl(opts.orderId), label: "Lihat status pesanan" } })
  );
}

/** Pengingat bayar — dikirim sekali untuk pesanan yang belum dibayar dan link bayarnya masih berlaku. */
export async function sendPaymentReminderEmail(
  to: string,
  data: { orderId: string; customerName: string; totalAmount: number; deadlineText: string; items: { name: string; quantity: number }[] }
): Promise<SendResult> {
  const first = esc(data.customerName.split(" ")[0] || "Kak");
  const items = data.items.map((it) => `${esc(it.name)} × ${it.quantity}`).join("<br />");
  const bodyHtml = `
    <p style="margin:12px 0 0;">Halo ${first}, pesananmu sudah kami simpan, tinggal dibayar. Selesaikan sebelum <strong>${esc(data.deadlineText)}</strong>. Lewat dari itu, pesanan batal otomatis.</p>
    ${panel("Pesananmu", items)}
    ${panel("Total", `<strong>${formatRupiah(data.totalAmount)}</strong>`)}
    ${panel("Nomor pesanan", `<span style="font-family:monospace;">#${shortId(data.orderId)}</span>`)}
    <p style="margin:20px 0 0;font-size:13px;color:#8a879c;">Sudah membayar? Abaikan email ini. Statusnya diperbarui begitu pembayaran terkonfirmasi.</p>`;

  return sendMail(
    to,
    `Pesanan #${shortId(data.orderId)} menunggu pembayaran`,
    brandEmail({ eyebrow: "Menunggu pembayaran", title: "Pesananmu tinggal dibayar.", bodyHtml, cta: { href: orderUrl(data.orderId), label: "Lanjutkan pembayaran" } })
  );
}

/* ----------------------- Akun ----------------------- */

/** Link verifikasi email setelah daftar atau ganti email. */
export async function sendVerifyEmail(to: string, opts: { name: string; url: string }): Promise<SendResult> {
  const first = esc(opts.name.split(" ")[0] || "Kak");
  return sendMail(
    to,
    "Verifikasi emailmu di Cleanova Circle",
    brandEmail({
      brand: "Circle",
      eyebrow: "Verifikasi email",
      title: "Benar ini emailmu?",
      bodyHtml: `<p style="margin:12px 0 0;">Halo ${first}, email ini dipakai untuk akun Cleanova Circle. Konfirmasi lewat tombol di bawah supaya invoice, nomor resi, dan pengingat rawat sampai ke kamu.</p>
        <p style="margin:12px 0 0;font-size:13px;color:#8a879c;">Tidak merasa mendaftar? Abaikan saja email ini.</p>`,
      cta: { href: opts.url, label: "Verifikasi email" },
    }),
    { fromName: "Cleanova Circle" }
  );
}

/** Kabar ke email lama saat email akun diganti, supaya pemilik tahu kalau itu bukan dirinya. */
export async function sendEmailChangedNotice(to: string, opts: { name: string; newEmail: string }): Promise<SendResult> {
  const first = esc(opts.name.split(" ")[0] || "Kak");
  return sendMail(
    to,
    "Email akun Cleanova Circle-mu diganti",
    brandEmail({
      brand: "Circle",
      eyebrow: "Keamanan akun",
      title: "Email akunmu diganti.",
      bodyHtml: `<p style="margin:12px 0 0;">Halo ${first}, email akun Cleanova Circle-mu baru saja diganti menjadi <strong>${esc(opts.newEmail)}</strong>.</p>
        <p style="margin:12px 0 0;">Kalau bukan kamu yang mengganti, segera hubungi kami.</p>`,
      cta: { href: `${siteUrl()}/kontak`, label: "Hubungi kami" },
    }),
    { fromName: "Cleanova Circle" }
  );
}

/** Konfirmasi terakhir setelah akun dihapus. */
export async function sendAccountDeletedEmail(to: string, opts: { name: string }): Promise<SendResult> {
  const first = esc(opts.name.split(" ")[0] || "Kak");
  return sendMail(
    to,
    "Akun Cleanova Circle-mu sudah dihapus",
    brandEmail({
      brand: "Circle",
      eyebrow: "Akun dihapus",
      title: "Sampai jumpa lagi.",
      bodyHtml: `<p style="margin:12px 0 0;">Halo ${first}, akunmu beserta Lemari, Galeri, ulasan, komentar, dan fotonya sudah kami hapus.</p>
        <p style="margin:12px 0 0;">Catatan pesanan tetap kami simpan untuk pembukuan dan garansi. Pesanan yang masih berjalan bisa dilacak dengan nomor pesanan dan email ini.</p>`,
      cta: { href: `${siteUrl()}/shop/pesanan`, label: "Lacak pesanan" },
    }),
    { fromName: "Cleanova Circle" }
  );
}

/** Link atur/ganti password. `welcome` = akun baru dibuatkan admin. */
export async function sendPasswordLinkEmail(to: string, opts: { name: string; url: string; welcome?: boolean; validFor: string }) {
  const first = esc(opts.name.split(" ")[0] || "Kak");
  const bodyHtml = opts.welcome
    ? `<p style="margin:12px 0 0;">Halo ${first}, tim Cleanova sudah membuatkan akun Cleanova Circle untukmu. Atur password-mu lewat tombol di bawah, lalu masuk dengan email ini.</p>
       <p style="margin:12px 0 0;font-size:13px;color:#8a879c;">Link berlaku ${opts.validFor} dan hanya bisa dipakai sekali.</p>`
    : `<p style="margin:12px 0 0;">Halo ${first}, kami menerima permintaan untuk mengatur ulang password akun Cleanova Circle-mu.</p>
       <p style="margin:12px 0 0;font-size:13px;color:#8a879c;">Link berlaku ${opts.validFor} dan hanya bisa dipakai sekali. Kalau kamu tidak meminta ini, abaikan saja email ini — password-mu tidak berubah.</p>`;

  return sendMail(
    to,
    opts.welcome ? "Akun Cleanova Circle-mu sudah siap" : "Atur ulang password Cleanova Circle",
    brandEmail({
      brand: "Circle",
      eyebrow: opts.welcome ? "Selamat datang" : "Keamanan akun",
      title: opts.welcome ? "Akunmu sudah dibuat." : "Atur ulang password.",
      bodyHtml,
      cta: { href: opts.url, label: opts.welcome ? "Atur password" : "Buat password baru" },
    }),
    { fromName: "Cleanova Circle" }
  );
}

/* ----------------------- Broadcast ----------------------- */

/** Bungkus isi broadcast admin dengan kerangka brand + link berhenti langganan. */
export function promoEmail(subject: string, htmlBody: string, unsubscribeUrl: string): string {
  return brandEmail({
    brand: "Circle",
    eyebrow: "Kabar Cleanova",
    title: esc(subject),
    bodyHtml: `<div style="margin-top:16px;">${htmlBody}</div>`,
    footerHtml: `Kamu menerima email ini karena setuju menerima promo dari Cleanova. <a href="${unsubscribeUrl}" style="color:#6e58b0;">Berhenti berlangganan</a>.`,
  });
}
