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

  const name = formData.get("name") as string;
  const password = formData.get("password") as string;
  const avatar = formData.get("avatar") as string; // Will receive "1.png", etc.

  if (!name || name.trim() === "") {
    throw new Error("Nama tidak boleh kosong");
  }

  const updateData: { name: string; password?: string; avatar?: string } = {
    name: name.trim(),
  };

  if (password && password.trim() !== "") {
    if (password.length < 6) throw new Error("Password baru minimal 6 karakter");
    // Simpan dalam bentuk hash bcrypt (login mendukung hash maupun data lama).
    updateData.password = await bcrypt.hash(password, 10);
  }

  // Hanya terima nama file avatar bawaan (1.png … 12.png).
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
