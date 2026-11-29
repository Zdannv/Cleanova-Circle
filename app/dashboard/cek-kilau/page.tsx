import type { Metadata } from "next";
import prisma from "../../../lib/prisma";
import CekKilauClient, { type QuizProduct, type QuizVideo } from "./CekKilauClient";

export const metadata: Metadata = { title: "Cek Kilau · Cleanova Circle" };

export default async function CekKilauPage() {
  const [videos, products] = await Promise.all([
    prisma.video.findMany({ orderBy: { createdAt: "desc" }, include: { Category: true } }),
    prisma.product.findMany({ where: { isActive: true, stock: { gt: 0 } }, orderBy: { soldCount: "desc" } }),
  ]);

  const quizVideos: QuizVideo[] = videos.map((v) => ({
    id: v.id,
    title: v.title,
    description: v.description,
    url: v.url,
    thumbnailUrl: v.thumbnailUrl,
    isVertical: v.isVertical,
    durationSeconds: v.durationSeconds,
    categoryName: v.Category?.name ?? null,
  }));
  const quizProducts: QuizProduct[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    imageUrl: p.imageUrl,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    highlights: p.highlights,
  }));

  return <CekKilauClient videos={quizVideos} products={quizProducts} />;
}
