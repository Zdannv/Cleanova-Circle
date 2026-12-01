"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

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
