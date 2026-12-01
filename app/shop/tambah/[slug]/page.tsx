import type { Metadata } from "next";
import { redirect } from "next/navigation";
import prisma from "../../../../lib/prisma";
import AddToCartRedirect from "./AddToCartRedirect";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Menambahkan ke keranjang · Cleanova Shop", robots: { index: false } };

/**
 * Tautan "tambah ke keranjang" yang bisa dipakai dari mana saja (Cek Kilau, Lemari, email pengingat):
 * /shop/tambah/<slug>?qty=1 → produk masuk keranjang lalu diarahkan ke halaman keranjang.
 */
export default async function AddToCartPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ qty?: string }> }) {
  const [{ slug }, { qty }] = await Promise.all([params, searchParams]);
  const p = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, name: true, price: true, imageUrl: true, stock: true, weight: true, isActive: true, slug: true },
  });
  if (!p || !p.isActive) redirect("/shop");
  if (p.stock <= 0) redirect(`/shop/${p.slug}`);

  const quantity = Math.min(p.stock, Math.max(1, Math.floor(Number(qty) || 1)));
  return (
    <AddToCartRedirect
      line={{ productId: p.id, name: p.name, price: p.price, imageUrl: p.imageUrl, stock: p.stock, weight: p.weight, quantity }}
    />
  );
}
