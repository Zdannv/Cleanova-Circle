"use server";

import { headers } from "next/headers";
import prisma from "../../../lib/prisma";
import { orderToken } from "../../../lib/sign";
import { clientIp, hitRateLimit, waitText } from "../../../lib/rate-limit";

/** Cari pesanan tamu dengan nomor pesanan + email. Mengembalikan URL bertanda tangan. */
export async function lookupOrderAction(rawNumber: string, rawEmail: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const number = rawNumber.trim().replace(/^#/, "").toLowerCase();
  const email = rawEmail.trim().toLowerCase();
  if (!/^[a-z0-9]{6,30}$/.test(number)) return { ok: false, error: "Nomor pesanan tidak valid. Lihat di email invoice, mis. #A1B2C3D4." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Format email tidak valid." };

  const limit = await hitRateLimit(`order-lookup:ip:${clientIp(await headers())}`, 10, 15 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${waitText(limit.retryAfterSec)}.` };

  const order = await prisma.order.findFirst({
    where: { id: { endsWith: number }, shippingEmail: { equals: email, mode: "insensitive" } },
    select: { id: true },
    orderBy: { createdAt: "desc" },
  });
  if (!order) return { ok: false, error: "Pesanan tidak ditemukan. Pastikan nomor pesanan & email sama dengan saat checkout." };
  return { ok: true, url: `/shop/pesanan/${order.id}?t=${orderToken(order.id)}` };
}
