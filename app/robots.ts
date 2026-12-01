import type { MetadataRoute } from "next";
import { siteUrl } from "../lib/sign";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/dashboard", "/api/", "/cetak-label", "/shop/cart", "/shop/pesanan", "/shop/tambah/", "/reset-password", "/lupa-password", "/promo/", "/pengingat/"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
