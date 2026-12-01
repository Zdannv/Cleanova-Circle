"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { isJewelryType, isMemberPhotoUrl } from "../../../lib/care";
import { reviewEligibility } from "../../../lib/reviews";
import { notify } from "../../../lib/notify";

type Result = { ok: true; glow?: "PENDING" | "SKIPPED" } | { ok: false; error: string };

export type ReviewInput = {
  productId: string;
  rating: number;
  text: string;
  photoUrl: string | null;
  glow: { beforeUrl: string; afterUrl: string; jewelryType: string } | null;
};

export async function submitReviewAction(input: ReviewInput): Promise<Result> {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "Masuk dulu untuk menulis ulasan." };

  const product = await prisma.product.findUnique({ where: { id: input.productId }, select: { id: true, slug: true, name: true } });
  if (!product) return { ok: false, error: "Produk tidak ditemukan." };

  const { eligible, orderId } = await reviewEligibility(userId, product.id);
  if (!eligible) return { ok: false, error: "Ulasan hanya untuk pembeli yang pesanannya sudah dikirim." };

  const rating = Math.round(Number(input.rating));
  if (!(rating >= 1 && rating <= 5)) return { ok: false, error: "Pilih 1–5 bintang." };
  const text = String(input.text ?? "").trim();
  if (text.length < 10) return { ok: false, error: "Ceritakan sedikit lagi (minimal 10 karakter)." };
  const photoUrl = input.photoUrl?.trim() || null;
  if (photoUrl && !isMemberPhotoUrl(photoUrl)) return { ok: false, error: "Foto tidak valid. Unggah ulang fotonya." };

  const isFirstReview = (await prisma.productReview.count({ where: { userId } })) === 0;
  await prisma.productReview.upsert({
    where: { productId_userId: { productId: product.id, userId } },
    create: { productId: product.id, userId, orderId, rating, text: text.slice(0, 600), photoUrl },
    update: { rating, text: text.slice(0, 600), photoUrl, status: "APPROVED" },
  });

  if (isFirstReview) {
    await notify(userId, { type: "badge", title: "Lencana baru: Pengulas 🏅", body: "Terima kasih sudah berbagi pengalaman.", href: "/dashboard/profile#lencana" });
  }

  // Opsional: kirim juga before–after ke Galeri Kilau (ditinjau admin).
  let glow: "PENDING" | "SKIPPED" | undefined;
  if (input.glow) {
    const { beforeUrl, afterUrl } = input.glow;
    const pending = await prisma.glowPost.count({ where: { userId, status: "PENDING" } });
    if (isMemberPhotoUrl(beforeUrl) && isMemberPhotoUrl(afterUrl) && beforeUrl !== afterUrl && pending < 3) {
      await prisma.glowPost.create({
        data: {
          userId,
          beforeUrl,
          afterUrl,
          caption: `${text.slice(0, 240)} — pakai ${product.name}`.slice(0, 280),
          jewelryType: isJewelryType(input.glow.jewelryType) ? input.glow.jewelryType : "lainnya",
        },
      });
      glow = "PENDING";
      revalidatePath("/admin", "layout");
    } else glow = "SKIPPED";
  }

  revalidatePath(`/shop/${product.slug}`);
  return { ok: true, glow };
}

export async function deleteOwnReviewAction(productId: string): Promise<Result> {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "Unauthorized" };
  const review = await prisma.productReview.findUnique({ where: { productId_userId: { productId, userId } }, select: { id: true, Product: { select: { slug: true } } } });
  if (!review) return { ok: false, error: "Ulasan tidak ditemukan." };
  await prisma.productReview.delete({ where: { id: review.id } });
  revalidatePath(`/shop/${review.Product.slug}`);
  return { ok: true };
}
