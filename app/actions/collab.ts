"use server";

import { headers } from "next/headers";
import prisma from "../../lib/prisma";
import { brandEmail, esc, sendMail } from "../../lib/mail";
import { clientIp, hitRateLimit, waitText } from "../../lib/rate-limit";
import { CollabSchema, collabTypeLabel, type CollabInput } from "../../lib/collab";

export type CollabResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const HOUR = 60 * 60 * 1000;

/**
 * Form kolaborasi dari footer/halaman kontak. Tidak menyimpan tabel baru: semua admin
 * mendapat notifikasi di web (bel Circle) berisi ringkasan + link WhatsApp pengirim,
 * dan email lengkap dengan Reply-To ke pengirim.
 */
export async function submitCollab(input: Partial<Record<keyof CollabInput | "website", string>>): Promise<CollabResult> {
  // Honeypot: kolom tersembunyi yang hanya diisi bot. Pura-pura berhasil.
  if (input.website) return { ok: true };

  const parsed = CollabSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Ada isian yang perlu diperbaiki.", fieldErrors };
  }
  const d = parsed.data;

  const ip = clientIp(await headers());
  const [byIp, byEmail] = await Promise.all([hitRateLimit(`collab:ip:${ip}`, 5, HOUR), hitRateLimit(`collab:email:${d.email}`, 3, 24 * HOUR)]);
  if (!byIp.ok || !byEmail.ok) {
    const wait = Math.max(byIp.ok ? 0 : byIp.retryAfterSec, byEmail.ok ? 0 : byEmail.retryAfterSec);
    return { ok: false, error: `Pengajuanmu sudah kami terima sebelumnya. Kalau mau menambah info, coba lagi ${waitText(wait)} lagi atau chat WhatsApp kami.` };
  }

  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true, email: true } });
  if (admins.length === 0) return { ok: false, error: "Form sedang tidak bisa dipakai. Silakan hubungi kami lewat WhatsApp." };

  const type = collabTypeLabel(d.type);
  const who = [d.name, d.company].filter(Boolean).join(" · ");
  const greet = `Halo ${d.name.split(" ")[0]}, terima kasih sudah mengajukan kerja sama "${type}" dengan Cleanova.`;
  const waReply = `https://wa.me/${d.phone}?text=${encodeURIComponent(greet)}`;

  try {
    await prisma.notification.createMany({
      data: admins.map((a) => ({
        userId: a.id,
        type: "admin-collab",
        title: `Kolaborasi baru: ${type}`.slice(0, 140),
        body: `${who}${d.city ? ` (${d.city})` : ""} · +${d.phone} · ${d.message}`.slice(0, 280),
        href: waReply,
      })),
    });
  } catch (err) {
    console.error("[collab] gagal menyimpan notifikasi:", err);
    return { ok: false, error: "Pengajuan gagal terkirim. Coba lagi, atau hubungi kami lewat WhatsApp." };
  }

  const row = (label: string, value: string) =>
    value
      ? `<tr><td style="padding:6px 12px 6px 0;color:#8a879c;font-size:13px;vertical-align:top;white-space:nowrap;">${label}</td><td style="padding:6px 0;font-size:14px;color:#16131f;">${value}</td></tr>`
      : "";
  const html = brandEmail({
    brand: "Circle",
    eyebrow: "Pengajuan kolaborasi",
    title: `${esc(type)}: ${esc(who)}`,
    bodyHtml: `
      <table style="margin-top:16px;border-collapse:collapse;">
        ${row("Jenis", esc(type))}
        ${row("Nama", esc(d.name))}
        ${row("Brand/instansi", esc(d.company))}
        ${row("Email", `<a href="mailto:${esc(d.email)}" style="color:#6e58b0;">${esc(d.email)}</a>`)}
        ${row("WhatsApp", `<a href="${esc(waReply)}" style="color:#6e58b0;">+${esc(d.phone)}</a>`)}
        ${row("Kota", esc(d.city))}
        ${row("Sosmed/website", esc(d.social))}
      </table>
      <div style="margin-top:16px;padding:14px 16px;border-radius:14px;background:#f6f5fb;font-size:14px;line-height:1.6;color:#16131f;white-space:pre-wrap;">${esc(d.message)}</div>
      <p style="margin-top:16px;font-size:13px;color:#8a879c;">Balas email ini untuk langsung menjawab pengirim.</p>`,
    cta: { href: waReply, label: "Balas lewat WhatsApp" },
  });
  await Promise.all(
    admins
      .filter((a) => a.email)
      .map((a) => sendMail(a.email!, `[Kolaborasi] ${type}: ${who}`, html, { fromName: "Cleanova Circle", headers: { "Reply-To": d.email } }))
  );

  return { ok: true };
}
