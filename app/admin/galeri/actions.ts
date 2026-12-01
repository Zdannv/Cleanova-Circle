"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { notify } from "../../../lib/notify";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") throw new Error("Unauthorized");
}

function revalidate() {
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard/galeri");
  revalidatePath("/dashboard");
}

export async function approveGlowAction(id: string): Promise<ActionResult> {
  await verifyAdmin();
  const post = await prisma.glowPost.update({
    where: { id },
    data: { status: "APPROVED", rejectReason: null, reviewedAt: new Date() },
    select: { userId: true, User: { select: { role: true } } },
  });
  if (post.User.role !== "ADMIN") {
    await notify(post.userId, { type: "glow-approved", title: "Postinganmu tampil di Galeri Kilau ✨", body: "Member lain sekarang bisa melihat dan memberi Kinclong pada hasil before–after-mu.", href: "/dashboard/galeri" });
  }
  revalidate();
  return { ok: true };
}

export async function rejectGlowAction(id: string, reason: string): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.glowPost.update({
    where: { id },
    data: { status: "REJECTED", isFeatured: false, rejectReason: reason.trim().slice(0, 160) || null, reviewedAt: new Date() },
    select: { userId: true },
  }).then(async (post) => {
    await notify(post.userId, {
      type: "glow-rejected",
      title: "Postingan Galeri belum bisa ditampilkan",
      body: reason.trim() ? `Catatan tim: ${reason.trim().slice(0, 160)}` : "Coba unggah ulang dengan foto yang lebih jelas.",
      href: "/dashboard/galeri",
    });
  });
  revalidate();
  return { ok: true };
}

export async function setGlowFeaturedAction(id: string, isFeatured: boolean): Promise<ActionResult> {
  await verifyAdmin();
  const post = await prisma.glowPost.findUnique({ where: { id }, select: { status: true } });
  if (post?.status !== "APPROVED") return { ok: false, error: "Hanya postingan yang tampil yang bisa disematkan." };
  await prisma.glowPost.update({ where: { id }, data: { isFeatured } });
  revalidate();
  return { ok: true };
}

export async function deleteGlowAction(id: string): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.glowPost.delete({ where: { id } });
  revalidate();
  return { ok: true };
}
