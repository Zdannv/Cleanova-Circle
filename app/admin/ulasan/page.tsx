import prisma from "../../../lib/prisma";
import ReviewsModeration, { type AdminReview } from "./ReviewsModeration";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const rows = await prisma.productReview.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { User: { select: { name: true, email: true, phone: true } }, Product: { select: { name: true, slug: true } } },
  });
  const reviews: AdminReview[] = rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    text: r.text,
    photoUrl: r.photoUrl,
    hidden: r.status === "HIDDEN",
    createdAt: r.createdAt.toISOString(),
    author: r.User.name,
    contact: r.User.email ?? r.User.phone ?? "",
    product: r.Product.name,
    productSlug: r.Product.slug,
  }));
  return <ReviewsModeration reviews={reviews} />;
}
