import type { MetadataRoute } from "next";
import prisma from "../lib/prisma";
import { siteUrl } from "../lib/sign";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [products, articles] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }).catch(() => []),
    prisma.article.findMany({ select: { slug: true, createdAt: true, coverImage: true } }).catch(() => []),
  ]);
  const fixed: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/artikel`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/register`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/kontak`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/kebijakan/pengembalian`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/kebijakan/syarat`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/kebijakan/privasi`, changeFrequency: "yearly", priority: 0.3 },
  ];
  return [
    ...fixed,
    ...products.map((p) => ({ url: `${base}/shop/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...articles.map((a) => ({
      url: `${base}/artikel/${a.slug}`,
      lastModified: a.createdAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      // Gambar cover ikut didaftarkan supaya bisa muncul di Google Gambar.
      ...(a.coverImage ? { images: [a.coverImage.startsWith("http") ? a.coverImage : `${base}${a.coverImage}`] } : {}),
    })),
  ];
}
