import prisma from "../../lib/prisma";
import CatalogClient from "./CatalogClient";
import { toShopProduct } from "../../lib/shop";
import { resolveSections } from "../../lib/landing";

export const metadata = {
  title: "Cleanova Shop — Pembersih Perhiasan Plant-Based",
  description: "Belanja pembersih perhiasan plant-based, paket hemat, gift box, dan aksesori perawatan perhiasan Cleanova.",
};

// Katalog harus selalu fresh — produk bisa ditambah/diubah admin kapan saja.
export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const [products, landing] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true }, orderBy: { createdAt: "desc" } }),
    prisma.landingPage.findUnique({ where: { id: "default" }, select: { sections: true } }),
  ]);
  const links = resolveSections(landing?.sections).links;

  return <CatalogClient products={products.map(toShopProduct)} shopeeUrl={links.shopee} tiktokShopUrl={links.tiktokShop} />;
}
