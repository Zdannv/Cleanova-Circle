import type { Metadata } from "next";
import { notFound } from "next/navigation";
import prisma from "../../../lib/prisma";
import { toShopProduct } from "../../../lib/shop";
import ProductDetailClient from "./ProductDetailClient";
import { siteUrl } from "../../../lib/sign";
import { autoVoucherInfo } from "../../../lib/voucher";
import { productReviews, reviewEligibility } from "../../../lib/reviews";
import ProductReviews from "./ProductReviews";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.product.findUnique({ where: { slug }, select: { name: true, description: true, imageUrl: true } });
  if (!p) return { title: "Produk tidak ditemukan — Cleanova Shop" };
  return {
    title: `${p.name} — Cleanova Shop`,
    description: p.description.slice(0, 155),
    openGraph: { title: `${p.name} — Cleanova Shop`, description: p.description.slice(0, 155), images: [p.imageUrl] },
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

  const session = await getServerSession(authOptions);
  const viewerId = session?.user?.id ?? null;
  const [promo, { reviews, summary }, eligibility, myReview] = await Promise.all([
    autoVoucherInfo(viewerId),
    productReviews(product.id, viewerId),
    reviewEligibility(viewerId, product.id),
    viewerId ? prisma.productReview.findUnique({ where: { productId_userId: { productId: product.id, userId: viewerId } } }) : null,
  ]);
  const base = siteUrl();
  const abs = (u: string) => (u.startsWith("http") ? u : `${base}${u}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description.slice(0, 500),
    image: [product.imageUrl, ...product.gallery].filter(Boolean).map(abs),
    sku: product.id,
    brand: { "@type": "Brand", name: "Cleanova" },
    category: product.category,
    offers: {
      "@type": "Offer",
      url: `${base}/shop/${product.slug}`,
      priceCurrency: "IDR",
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(summary.count > 0
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: Number(summary.average.toFixed(1)), reviewCount: summary.count, bestRating: 5, worstRating: 1 },
          review: reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
            author: { "@type": "Person", name: r.author },
            datePublished: r.createdAt.slice(0, 10),
            reviewBody: r.text,
          })),
        }
      : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductDetailClient product={toShopProduct(product)} related={related.map(toShopProduct)} perk={promo.myPerk ? { kind: "mine", text: promo.myPerk } : promo.memberPerk ? { kind: "guest", text: promo.memberPerk } : null}>
        <ProductReviews
          productId={product.id}
          productSlug={product.slug}
          summary={summary}
          reviews={reviews}
          isLoggedIn={!!viewerId}
          eligible={eligibility.eligible}
          mine={myReview ? { rating: myReview.rating, text: myReview.text, photoUrl: myReview.photoUrl, hidden: myReview.status === "HIDDEN" } : null}
        />
      </ProductDetailClient>
    </>
  );
}
