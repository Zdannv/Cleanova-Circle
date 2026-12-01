import prisma from "./prisma";

export type ReviewDTO = {
  id: string;
  rating: number;
  text: string;
  photoUrl: string | null;
  createdAt: string;
  author: string;
  avatar: string | null;
  isMine: boolean;
};

export type ReviewSummary = { count: number; average: number; distribution: number[] };

/** Nama tampilan yang menjaga privasi: "Rina S." */
export const displayName = (name: string) => {
  const [first, second] = name.trim().split(/\s+/);
  return second ? `${first} ${second[0].toUpperCase()}.` : first || "Pembeli";
};

/** Pembeli terverifikasi = punya pesanan (dikirim/selesai) berisi produk ini. */
export async function reviewEligibility(userId: string | null | undefined, productId: string) {
  if (!userId) return { eligible: false as const, orderId: null };
  const order = await prisma.order.findFirst({
    where: { userId, status: { in: ["SHIPPED", "COMPLETED"] }, OrderItem: { some: { productId } } },
    select: { id: true },
    orderBy: { createdAt: "desc" },
  });
  return order ? { eligible: true as const, orderId: order.id } : { eligible: false as const, orderId: null };
}

export async function productReviews(productId: string, viewerId?: string | null) {
  const [rows, stats] = await Promise.all([
    prisma.productReview.findMany({
      where: { productId, status: "APPROVED" },
      orderBy: [{ createdAt: "desc" }],
      take: 30,
      include: { User: { select: { name: true, avatar: true } } },
    }),
    prisma.productReview.groupBy({ by: ["rating"], where: { productId, status: "APPROVED" }, _count: { rating: true } }),
  ]);
  const distribution = [1, 2, 3, 4, 5].map((r) => stats.find((s) => s.rating === r)?._count.rating ?? 0);
  const count = distribution.reduce((a, b) => a + b, 0);
  const average = count ? distribution.reduce((a, n, i) => a + n * (i + 1), 0) / count : 0;
  const reviews: ReviewDTO[] = rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    text: r.text,
    photoUrl: r.photoUrl,
    createdAt: r.createdAt.toISOString(),
    author: displayName(r.User.name),
    avatar: r.User.avatar,
    isMine: !!viewerId && r.userId === viewerId,
  }));
  return { reviews, summary: { count, average, distribution } satisfies ReviewSummary };
}
