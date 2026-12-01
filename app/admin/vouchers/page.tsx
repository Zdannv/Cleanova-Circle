import prisma from "../../../lib/prisma";
import VouchersClient, { type VoucherRow } from "./VouchersClient";

export const dynamic = "force-dynamic";

export default async function AdminVouchersPage() {
  const [vouchers, usage] = await Promise.all([
    prisma.voucher.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "desc" }] }),
    prisma.order.groupBy({
      by: ["voucherCode"],
      where: { voucherCode: { not: null }, status: { in: ["PAID", "PACKED", "SHIPPED", "COMPLETED"] } },
      _sum: { discountAmount: true },
    }),
  ]);
  const spent = Object.fromEntries(usage.map((u) => [u.voucherCode, u._sum.discountAmount ?? 0]));

  const rows: VoucherRow[] = vouchers.map((v) => ({
    id: v.id,
    code: v.code,
    description: v.description,
    type: v.type,
    value: v.value,
    minSpend: v.minSpend,
    maxDiscount: v.maxDiscount,
    quota: v.quota,
    usedCount: v.usedCount,
    membersOnly: v.membersOnly,
    autoApply: v.autoApply,
    startsAt: v.startsAt?.toISOString() ?? null,
    endsAt: v.endsAt?.toISOString() ?? null,
    isActive: v.isActive,
    totalDiscount: spent[v.code] ?? 0,
  }));

  // eslint-disable-next-line react-hooks/purity -- dihitung sekali per request di server
  const now = Date.now();
  return <VouchersClient vouchers={rows} now={now} />;
}
