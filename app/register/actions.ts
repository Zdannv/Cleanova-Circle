"use server";

import prisma from "../../lib/prisma";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { after } from "next/server";
import { RegisterSchema } from "../../lib/validations";
import { clientIp, hitRateLimit, waitText } from "../../lib/rate-limit";
import { sendVerifyEmail } from "../../lib/mail";
import { emailVerifyUrl } from "../../lib/sign";

type RegisterInput = {
  name: string;
  email: string;
  password: string;
  acceptsMarketing: boolean;
};

type RegisterResult = { success: true } | { success: false; error: string };

/**
 * Pendaftaran mandiri publik (Lead Magnet).
 * - Validasi input dasar + cek email duplikat.
 * - Password di-hash (bcrypt) sebelum disimpan.
 */
export async function registerUserAction(input: RegisterInput): Promise<RegisterResult> {
  // 1. Anti-spam: maks 5 pendaftaran per IP per jam (tersimpan di DB, aman untuk serverless).
  const ip = clientIp(await headers());
  const limit = await hitRateLimit(`register:ip:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return { success: false, error: `Terlalu banyak pendaftaran dari jaringan ini. Coba lagi dalam ${waitText(limit.retryAfterSec)}.` };
  }

  // 2. Validasi dengan Zod
  const validationResult = RegisterSchema.safeParse(input);
  if (!validationResult.success) {
    return { success: false, error: validationResult.error.issues[0].message };
  }

  const { name, email, password, acceptsMarketing } = validationResult.data;

  // Cek email sudah terdaftar.
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { success: false, error: "Email ini sudah terdaftar. Silakan login." };
  }

  // Hash password.
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name,
        email,
        password: hashedPassword,
        role: "USER",
        acceptsMarketing,
      },
      select: { id: true },
    });
    // Dikirim setelah respons, supaya pendaftaran tidak menunggu server email.
    after(() => sendVerifyEmail(email, { name, url: emailVerifyUrl(user.id, email) }));
    return { success: true };
  } catch (err) {
    // Tangani race condition unique constraint (P2002).
    if ((err as { code?: string })?.code === "P2002") {
      return { success: false, error: "Email ini sudah terdaftar. Silakan login." };
    }
     
    console.error("[register] gagal membuat user:", err);
    return { success: false, error: "Gagal mendaftar. Coba lagi nanti." };
  }
}
