import prisma from "../../../lib/prisma";
import { orderToken } from "../../../lib/sign";
import OrdersClient, { type AdminOrder } from "./OrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ buka?: string }> }) {
  const { buka } = await searchParams;
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { OrderItem: true },
  });

  const serial: AdminOrder[] = orders.map((o) => ({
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
    notes: o.notes,
    isMember: !!o.userId,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt?.toISOString() ?? null,
    shippedAt: o.shippedAt?.toISOString() ?? null,
    customerUrl: `/shop/pesanan/${o.id}?t=${orderToken(o.id)}`,
    items: o.OrderItem.map((it) => ({ id: it.id, name: it.name, price: it.price, quantity: it.quantity, imageUrl: it.imageUrl })),
  }));

  // ?buka=<id> (dari email/notifikasi admin) langsung membuka detail pesanan itu.
  return <OrdersClient orders={serial} initialOpenId={buka ?? null} />;
}
