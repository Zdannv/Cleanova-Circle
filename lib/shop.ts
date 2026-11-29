// Helper bersama untuk Toko Cleanova (katalog, detail produk, landing, admin).

export const PRODUCT_CATEGORIES = ["Pembersih", "Paket Hemat", "Gift Box", "Aksesori"] as const;

export type ShopProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  weight: number;
  imageUrl: string;
  gallery: string[];
  category: string;
  highlights: string[];
  soldCount: number;
  rating: number | null;
  createdAt: string;
};

export const formatRupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

/** Persentase diskon (dibulatkan), atau null bila tidak ada diskon. */
export function discountPercent(price: number, compareAtPrice?: number | null): number | null {
  if (!compareAtPrice || compareAtPrice <= price) return null;
  return Math.round((1 - price / compareAtPrice) * 100);
}

/** 5000 → "5rb+", 12500 → "12rb+", 480 → "480". */
export function formatSold(n: number): string {
  if (n >= 1000) return `${Math.floor(n / 1000)}rb+`;
  return String(n);
}

/** Ubah baris Prisma menjadi objek yang aman dikirim ke client component. */
export function toShopProduct(p: {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  weight: number;
  imageUrl: string;
  gallery: string[];
  category: string;
  highlights: string[];
  soldCount: number;
  rating: number | null;
  createdAt: Date;
}): ShopProduct {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    stock: p.stock,
    weight: p.weight,
    imageUrl: p.imageUrl,
    gallery: p.gallery,
    category: p.category,
    highlights: p.highlights,
    soldCount: p.soldCount,
    rating: p.rating,
    createdAt: p.createdAt.toISOString(),
  };
}
