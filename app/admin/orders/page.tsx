import prisma from "../../../lib/prisma";
import { orderToken } from "../../../lib/sign";
import { TODO_STATUSES, clampPage, orderWhere, parseOrderFilter } from "../../../lib/admin-orders";
import { readTrackingInfo } from "../../../lib/tracking-info";
import type { Prisma } from "../../../generated/prisma/client";
import OrdersClient, { type AdminOrder } from "./OrdersClient";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

const toAdminOrder = (o: Prisma.OrderGetPayload<{ include: { OrderItem: true } }>): AdminOrder => ({
  id: o.id,
  status: o.status,
  totalAmount: o.totalAmount,
  shippingCost: o.shippingCost,
  discountAmount: o.discountAmount,
  voucherCode: o.voucherCode,
  shippingName: o.shippingName,
  shippingPhone: o.shippingPhone,
  shippingEmail: o.shippingEmail,
  shippingAddress: o.shippingAddress,
  courier: o.courier,
  courierService: o.courierService,
  trackingNumber: o.trackingNumber,
  tracking: readTrackingInfo(o.trackingInfo),
  trackingCheckedAt: o.trackingCheckedAt?.toISOString() ?? null,
  notes: o.notes,
  isMember: !!o.userId,
  createdAt: o.createdAt.toISOString(),
  paidAt: o.paidAt?.toISOString() ?? null,
  shippedAt: o.shippedAt?.toISOString() ?? null,
  completedAt: o.completedAt?.toISOString() ?? null,
  paymentRemindedAt: o.paymentRemindedAt?.toISOString() ?? null,
  customerUrl: `/shop/pesanan/${o.id}?t=${orderToken(o.id)}`,
  items: o.OrderItem.map((it) => ({ id: it.id, name: it.name, price: it.price, quantity: it.quantity, imageUrl: it.imageUrl })),
});

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ buka?: string; status?: string; q?: string; hal?: string }> }) {
  const { buka, status, q = "", hal } = await searchParams;

  const grouped = await prisma.order.groupBy({ by: ["status"], _count: { _all: true } });
  const counts: Record<string, number> = { ALL: 0, TODO: 0 };
  for (const g of grouped) {
    counts[g.status] = g._count._all;
    counts.ALL += g._count._all;
    if (TODO_STATUSES.includes(g.status)) counts.TODO += g._count._all;
  }

  // Tanpa pilihan tab: buka yang perlu dikerjakan dulu. Saat mencari, cari di semua pesanan.
  const filter = parseOrderFilter(status) ?? (counts.TODO > 0 && !q ? "TODO" : "ALL");
  const where = orderWhere(filter, q);
  const total = q ? await prisma.order.count({ where }) : counts[filter] ?? 0;
  const page = clampPage(hal, total, PAGE_SIZE);

  const [orders, opened] = await Promise.all([
    prisma.order.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { OrderItem: true } }),
    // ?buka=<id> (dari email/notifikasi, atau panel yang sedang terbuka) bisa berada di luar halaman ini.
    buka ? prisma.order.findUnique({ where: { id: buka }, include: { OrderItem: true } }) : null,
  ]);

  return (
    <OrdersClient
      orders={orders.map(toAdminOrder)}
      opened={opened ? toAdminOrder(opened) : null}
      counts={counts}
      filter={filter}
      query={q}
      page={page}
      pageSize={PAGE_SIZE}
      total={total}
    />
  );
}
