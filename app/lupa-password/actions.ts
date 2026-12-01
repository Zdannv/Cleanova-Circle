"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import prisma from "../../lib/prisma";
import { sendPasswordLinkEmail } from "../../lib/mail";
import { clearRateLimit, clientIp, hitRateLimit, waitText } from "../../lib/rate-limit";
import { parsePasswordResetToken, passwordResetToken, passwordResetUrl, verifyPasswordResetToken } from "../../lib/sign";

type Result = { ok: true } | { ok: false; error: string };

/** Kirim link reset. Selalu membalas "ok" agar tidak membocorkan email mana yang terdaftar. */
export async function requestPasswordResetAction(rawEmail: string): Promise<Result> {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Format email tidak valid." };

  const ip = clientIp(await headers());
  const [perIp, perEmail] = await Promise.all([
    hitRateLimit(`reset:ip:${ip}`, 6, 60 * 60 * 1000),
    hitRateLimit(`reset:email:${email}`, 3, 60 * 60 * 1000),
  ]);
  if (!perIp.ok || !perEmail.ok) {
    return { ok: false, error: `Terlalu banyak permintaan. Coba lagi dalam ${waitText(Math.max(perIp.retryAfterSec, perEmail.retryAfterSec))}.` };
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, email: true, password: true } });
  if (user?.email) {
    const token = passwordResetToken(user, 60 * 60 * 1000);
    await sendPasswordLinkEmail(user.email, { name: user.name, url: passwordResetUrl(token), validFor: "1 jam" });
  }
  return { ok: true };
}

export async function resetPasswordAction(token: string, password: string): Promise<Result> {
  if (password.length < 6) return { ok: false, error: "Password minimal 6 karakter." };
  const parsed = parsePasswordResetToken(token);
  const user = parsed ? await prisma.user.findUnique({ where: { id: parsed.userId }, select: { id: true, email: true, phone: true, password: true } }) : null;
  if (!user || !verifyPasswordResetToken(token, user, Date.now())) {
    return { ok: false, error: "Link sudah kedaluwarsa atau sudah dipakai. Minta link baru." };
  }

  await prisma.user.update({ where: { id: user.id }, data: { password: await bcrypt.hash(password, 10) } });
  await Promise.all([
    user.email ? clearRateLimit(`login:id:${user.email}`) : null,
    user.phone ? clearRateLimit(`login:id:${user.phone}`) : null,
  ]);
  return { ok: true };
}
