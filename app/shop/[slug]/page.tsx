import type { Metadata } from "next";
import { notFound } from "next/navigation";
import prisma from "../../../lib/prisma";
import { toShopProduct } from "../../../lib/shop";
import ProductDetailClient from "./ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.product.findUnique({ where: { slug }, select: { name: true, description: true, imageUrl: true } });
  if (!p) return { title: "Produk tidak ditemukan — Cleanova Shop" };
  return {
    title: `${p.name} — Cleanova Shop`,
    description: p.description.slice(0, 155),
    openGraph: { images: [p.imageUrl] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product || !product.isActive) notFound();

  const others = await prisma.product.findMany({
    where: { isActive: true, id: { not: product.id } },
    orderBy: { soldCount: "desc" },
    take: 12,
  });
  const related = [...others.filter((o) => o.category === product.category), ...others.filter((o) => o.category !== product.category)].slice(0, 4);

  return <ProductDetailClient product={toShopProduct(product)} related={related.map(toShopProduct)} />;
}
