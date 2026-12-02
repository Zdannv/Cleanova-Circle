"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import bcrypt from "bcryptjs";
import { deleteUserAccount } from "../../../lib/account";
import { sendAccountDeletedEmail, sendEmailChangedNotice, sendVerifyEmail } from "../../../lib/mail";
import { hitRateLimit, waitText } from "../../../lib/rate-limit";
import { emailVerifyUrl } from "../../../lib/sign";

type Result = { ok: true } | { ok: false; error: string };

const HOUR = 60 * 60 * 1000;

/** Cek password untuk aksi sensitif (ganti email, hapus akun), dengan batas percobaan per akun. */
async function confirmPassword(userId: string, password: string): Promise<{ ok: true; user: { id: string; name: string; email: string | null; role: string; emailVerifiedAt: Date | null } } | { ok: false; error: string }> {
  const limit = await hitRateLimit(`confirm-password:${userId}`, 8, 15 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${waitText(limit.retryAfterSec)}.` };
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, emailVerifiedAt: true, password: true },
  });
  if (!user) return { ok: false, error: "Akun tidak ditemukan. Coba masuk ulang." };
  if (!user.password || !(await bcrypt.compare(String(password ?? ""), user.password))) return { ok: false, error: "Password salah." };
  return { ok: true, user };
}

export async function updateProfileAction(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const name = ((formData.get("name") as string | null) ?? "").trim();
  const password = (formData.get("password") as string | null) ?? "";
  const currentPassword = (formData.get("currentPassword") as string | null) ?? "";
  const avatar = formData.get("avatar") as string; // "1.png" … "12.png"

  if (!name) throw new Error("Nama tidak boleh kosong");

  const updateData: { name: string; password?: string; avatar?: string } = { name };

  if (password.trim() !== "") {
    if (password.length < 6) throw new Error("Password baru minimal 6 karakter");
    // Wajib konfirmasi password lama — mencegah sesi yang tertinggal di perangkat lain mengambil alih akun.
    const current = await prisma.user.findUnique({ where: { id: session.user.id }, select: { password: true } });
    if (current?.password && !(await bcrypt.compare(currentPassword, current.password))) {
      throw new Error("Password saat ini salah.");
    }
    updateData.password = await bcrypt.hash(password, 10);
  }

  if (avatar && /^(?:[1-9]|1[0-2])\.png$/.test(avatar)) {
    updateData.avatar = avatar;
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: updateData,
  });

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
}

export async function setMarketingAction(acceptsMarketing: boolean) {
  const session = await getServerSession(authOptions);
  if (!session?.user) throw new Error("Unauthorized");
  await prisma.user.update({ where: { id: session.user.id }, data: { acceptsMarketing } });
  revalidatePath("/dashboard/profile");
}

/** Kirim ulang link verifikasi ke email akun yang sedang masuk. */
export async function resendVerifyEmailAction(): Promise<Result> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Masuk lagi." };
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, email: true, emailVerifiedAt: true } });
  if (!user?.email) return { ok: false, error: "Akunmu belum punya email." };
  if (user.emailVerifiedAt) return { ok: false, error: "Emailmu sudah terverifikasi. Muat ulang halaman ini." };

  const limit = await hitRateLimit(`verify-email:${user.id}`, 3, HOUR);
  if (!limit.ok) return { ok: false, error: `Link sudah dikirim beberapa kali. Coba lagi dalam ${waitText(limit.retryAfterSec)}.` };
  const sent = await sendVerifyEmail(user.email, { name: user.name, url: emailVerifyUrl(user.id, user.email) });
  return sent.success ? { ok: true } : { ok: false, error: "Email gagal dikirim. Coba lagi nanti." };
}

/** Ganti (atau tambah) email akun. Email baru harus diverifikasi lagi; email lama yang terverifikasi dikabari. */
export async function changeEmailAction(rawEmail: string, password: string): Promise<Result> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Masuk lagi." };
  const email = String(rawEmail ?? "").trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Format email tidak valid." };

  const check = await confirmPassword(session.user.id, password);
  if (!check.ok) return check;
  const { user } = check;
  if (user.email === email) return { ok: false, error: "Itu sudah email akunmu." };

  const limit = await hitRateLimit(`change-email:${user.id}`, 5, 24 * HOUR);
  if (!limit.ok) return { ok: false, error: `Terlalu sering mengganti email. Coba lagi dalam ${waitText(limit.retryAfterSec)}.` };

  try {
    await prisma.user.update({ where: { id: user.id }, data: { email, emailVerifiedAt: null } });
  } catch (err) {
    if ((err as { code?: string })?.code === "P2002") return { ok: false, error: "Email ini sudah dipakai akun lain." };
    throw err;
  }

  after(async () => {
    await sendVerifyEmail(email, { name: user.name, url: emailVerifyUrl(user.id, email) });
    if (user.email && user.emailVerifiedAt) await sendEmailChangedNotice(user.email, { name: user.name, newEmail: email });
  });
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Hapus akun sendiri secara permanen. Akun admin ditolak supaya panel tidak kehilangan pengelolanya. */
export async function deleteOwnAccountAction(password: string): Promise<Result> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Masuk lagi." };
  const check = await confirmPassword(session.user.id, password);
  if (!check.ok) return check;
  const { user } = check;
  if (user.role === "ADMIN") return { ok: false, error: "Akun admin tidak bisa dihapus sendiri. Minta admin lain mencabut akses adminmu dulu." };

  await deleteUserAccount(user.id);
  if (user.email) {
    const to = user.email;
    after(() => sendAccountDeletedEmail(to, { name: user.name }));
  }
  return { ok: true };
}
