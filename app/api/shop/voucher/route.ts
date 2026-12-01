import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import prisma from "../../../../lib/prisma";
import { bestAutoVoucher, evaluateVoucher } from "../../../../lib/voucher";
import { clientIp, hitRateLimit } from "../../../../lib/rate-limit";

/** Pratinjau voucher di keranjang. Subtotal dihitung ulang dari harga di DB. */
export async function POST(req: Request) {
  const limit = await hitRateLimit(`voucher:ip:${clientIp(req.headers)}`, 30, 10 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ ok: false, error: "Terlalu banyak percobaan. Coba lagi sebentar." }, { status: 429 });

  let body: { code?: unknown; items?: unknown; auto?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Body tidak valid." }, { status: 400 });
  }
  const code = typeof body.code === "string" ? body.code : "";
  const items = Array.isArray(body.items) ? (body.items as { productId?: unknown; quantity?: unknown }[]).slice(0, 50) : [];

  const qty = new Map<string, number>();
  for (const it of items) {
    if (typeof it?.productId !== "string") continue;
    qty.set(it.productId, (qty.get(it.productId) ?? 0) + Math.max(1, Math.floor(Number(it.quantity) || 0)));
  }
  const products = await prisma.product.findMany({ where: { id: { in: [...qty.keys()] }, isActive: true }, select: { id: true, price: true } });
  const subtotal = products.reduce((a, p) => a + p.price * (qty.get(p.id) ?? 0), 0);

  const session = await getServerSession(authOptions).catch(() => null);
  const userId = session?.user?.id ?? null;
  if (body.auto === true) {
    const best = await bestAutoVoucher(subtotal, userId);
    return NextResponse.json(best ? { ...best, auto: true } : { ok: false, error: "Tidak ada promo otomatis." });
  }
  const result = await evaluateVoucher(code, subtotal, userId);
  return NextResponse.json(result);
}
