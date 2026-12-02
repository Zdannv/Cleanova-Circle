import { ORDER_STATUS } from "./order-status";
import type { Prisma } from "../generated/prisma/client";
import type { OrderStatus } from "../generated/prisma/enums";

/** Tab di halaman pesanan admin. TODO = sudah dibayar, perlu dikirim. */
export type OrderFilter = "TODO" | "ALL" | OrderStatus;

export const TODO_STATUSES: OrderStatus[] = ["PAID", "PACKED"];

export function parseOrderFilter(raw: string | null | undefined): OrderFilter | null {
  return raw === "TODO" || raw === "ALL" || (raw && Object.hasOwn(ORDER_STATUS, raw)) ? (raw as OrderFilter) : null;
}

/** Syarat query pesanan dari tab + kata kunci. Dipakai daftar admin dan ekspor CSV supaya isinya sama. */
export function orderWhere(filter: OrderFilter, rawQuery = ""): Prisma.OrderWhereInput {
  const q = rawQuery.trim().replace(/^#/, "").slice(0, 100);
  const contains = { contains: q, mode: "insensitive" as const };
  return {
    ...(filter === "TODO" ? { status: { in: TODO_STATUSES } } : filter === "ALL" ? {} : { status: filter }),
    ...(q
      ? {
          OR: [
            { id: contains },
            { shippingName: contains },
            { shippingPhone: contains },
            { shippingEmail: contains },
            { trackingNumber: contains },
            { voucherCode: contains },
          ],
        }
      : {}),
  };
}

/** Nomor halaman dari URL, dijepit ke rentang yang ada. */
export function clampPage(raw: string | null | undefined, total: number, pageSize: number): number {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) && n >= 1 ? Math.min(n, last) : 1;
}
