import { getServerSession } from "next-auth";
import { authOptions } from "../../../api/auth/[...nextauth]/route";
import prisma from "../../../../lib/prisma";
import { ORDER_STATUS, orderNumber } from "../../../../lib/order-status";
import { orderWhere, parseOrderFilter } from "../../../../lib/admin-orders";

const cell = (v: string | number | null | undefined) => {
  const s = v == null ? "" : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const fmt = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(d) : "";

/** Ekspor pesanan ke CSV (bisa dibuka di Excel/Google Sheets). Isinya mengikuti tab (?status=) dan pencarian (?q=) di halaman pesanan. */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") return new Response("Unauthorized", { status: 401 });

  const params = new URL(req.url).searchParams;
  const filter = parseOrderFilter(params.get("status")) ?? "ALL";
  const where = orderWhere(filter, params.get("q") ?? "");
  const orders = await prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, include: { OrderItem: true } });

  const header = ["No pesanan", "ID", "Dibuat", "Dibayar", "Status", "Nama", "HP", "Email", "Alamat", "Kurir", "Layanan", "Resi", "Item", "Jumlah barang", "Subtotal", "Voucher", "Diskon", "Ongkir", "Total", "Catatan"];
  const rows = orders.map((o) => {
    const subtotal = o.OrderItem.reduce((a, it) => a + it.price * it.quantity, 0);
    return [
      `#${orderNumber(o.id)}`,
      o.id,
      fmt(o.createdAt),
      fmt(o.paidAt),
      ORDER_STATUS[o.status].label,
      o.shippingName,
      o.shippingPhone,
      o.shippingEmail,
      o.shippingAddress,
      o.courier?.toUpperCase(),
      o.courierService?.toUpperCase(),
      o.trackingNumber,
      o.OrderItem.map((it) => `${it.name} x${it.quantity}`).join("; "),
      o.OrderItem.reduce((a, it) => a + it.quantity, 0),
      subtotal,
      o.voucherCode,
      o.discountAmount,
      o.shippingCost,
      o.totalAmount,
      o.notes,
    ].map(cell).join(",");
  });

  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  return new Response("﻿" + [header.join(","), ...rows].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pesanan-cleanova-${filter === "ALL" ? "" : filter === "TODO" ? "perlu-dikirim-" : `${filter.toLowerCase()}-`}${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
