"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { notify } from "../../../lib/notify";
import { isJewelryType, isMemberPhotoUrl } from "../../../lib/care";

type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const MAX_PENDING = 3;

async function requireUser() {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id as string | undefined;
  if (!id) throw new Error("Unauthorized");
  return { id, isAdmin: session!.user.role === "ADMIN" };
}

function revalidate() {
  revalidatePath("/dashboard/galeri");
  revalidatePath("/dashboard");
  revalidatePath("/admin", "layout");
}

export async function createGlowPostAction(input: {
  beforeUrl: string;
  afterUrl: string;
  caption: string;
  jewelryType: string;
  allowRepost: boolean;
}): Promise<Result<{ status: "PENDING" | "APPROVED" }>> {
  const user = await requireUser();
  const beforeUrl = String(input.beforeUrl ?? "").trim();
  const afterUrl = String(input.afterUrl ?? "").trim();
  if (!beforeUrl || !afterUrl) return { ok: false, error: "Unggah foto sebelum dan sesudah." };
  if (!isMemberPhotoUrl(beforeUrl) || !isMemberPhotoUrl(afterUrl)) return { ok: false, error: "Foto tidak valid. Unggah ulang fotonya." };
  if (beforeUrl === afterUrl) return { ok: false, error: "Foto sebelum dan sesudah tidak boleh sama." };
  const jewelryType = isJewelryType(input.jewelryType) ? input.jewelryType : "lainnya";
  const caption = String(input.caption ?? "").trim().slice(0, 280);

  if (!user.isAdmin) {
    const pending = await prisma.glowPost.count({ where: { userId: user.id, status: "PENDING" } });
    if (pending >= MAX_PENDING) return { ok: false, error: `Kamu masih punya ${pending} kiriman yang menunggu ditinjau. Tunggu sebentar ya.` };
  }

  // Kiriman admin langsung tampil; kiriman member ditinjau dulu.
  const status = user.isAdmin ? "APPROVED" : "PENDING";
  await prisma.glowPost.create({
    data: { userId: user.id, beforeUrl, afterUrl, caption, jewelryType, allowRepost: !!input.allowRepost, status, reviewedAt: user.isAdmin ? new Date() : null },
  });
  revalidate();
  return { ok: true, data: { status } };
}

export async function deleteOwnGlowPostAction(id: string): Promise<Result> {
  const user = await requireUser();
  const post = await prisma.glowPost.findFirst({ where: { id, userId: user.id }, select: { id: true } });
  if (!post) return { ok: false, error: "Kiriman tidak ditemukan." };
  await prisma.glowPost.delete({ where: { id } });
  revalidate();
  return { ok: true, data: undefined };
}

export async function toggleGlowReactionAction(postId: string): Promise<Result<{ reacted: boolean; count: number }>> {
  const user = await requireUser();
  const post = await prisma.glowPost.findFirst({ where: { id: postId, status: "APPROVED" }, select: { id: true, userId: true } });
  if (!post) return { ok: false, error: "Postingan tidak ditemukan." };

  const existing = await prisma.glowReaction.findUnique({ where: { postId_userId: { postId, userId: user.id } } });
  if (existing) await prisma.glowReaction.delete({ where: { id: existing.id } });
  else {
    const created = await prisma.glowReaction.create({ data: { postId, userId: user.id } }).catch(() => null);
    if (created && post.userId !== user.id) {
      const me = await prisma.user.findUnique({ where: { id: user.id }, select: { name: true } });
      await notify(post.userId, { type: "glow-reaction", title: `${me?.name.split(" ")[0] ?? "Seseorang"} memberi ✨ Kinclong pada postinganmu`, href: "/dashboard/galeri" });
    }
  }

  const count = await prisma.glowReaction.count({ where: { postId } });
  revalidatePath("/dashboard/galeri");
  return { ok: true, data: { reacted: !existing, count } };
}
