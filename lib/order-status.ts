import type { OrderStatus } from "../generated/prisma/enums";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: "muted" | "plum" | "violet" | "green" | "rose"; hint: string }> = {
  PENDING: { label: "Menunggu pembayaran", tone: "muted", hint: "Selesaikan pembayaran agar pesanan diproses." },
  PAID: { label: "Dibayar", tone: "plum", hint: "Pembayaran diterima." },
  PACKED: { label: "Dikemas", tone: "plum", hint: "Pembayaran diterima, pesanan sedang kami siapkan." },
  SHIPPED: { label: "Dikirim", tone: "violet", hint: "Paket sudah diserahkan ke kurir." },
  COMPLETED: { label: "Selesai", tone: "green", hint: "Paket sudah sampai. Terima kasih!" },
  CANCELLED: { label: "Dibatalkan", tone: "rose", hint: "Pesanan dibatalkan atau pembayaran kedaluwarsa." },
};

export const TONE_BADGE: Record<(typeof ORDER_STATUS)[OrderStatus]["tone"], string> = {
  muted: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300",
  plum: "bg-lavender-soft text-plum dark:bg-plum/30 dark:text-lavender",
  violet: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200",
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  rose: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200",
};

/** Nomor pesanan pendek yang ditampilkan ke pembeli (8 karakter terakhir id). */
export const orderNumber = (id: string) => id.slice(-8).toUpperCase();

/** Batas bayar = 23 jam sejak pesanan dibuat (sama dengan expiry Snap). */
export const paymentDeadline = (createdAt: Date) => new Date(createdAt.getTime() + 23 * 60 * 60 * 1000);

export const formatDateTimeID = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(d) + " WIB";
