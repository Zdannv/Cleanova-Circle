import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { formatRupiah } from "../../../lib/shop";
import { ORDER_STATUS, TONE_BADGE, formatDateTimeID, orderNumber } from "../../../lib/order-status";
import LookupForm from "./LookupForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pesanan saya · Cleanova Shop", robots: { index: false } };

export default async function MyOrdersPage() {
  const session = await getServerSession(authOptions);
  const orders = session?.user?.id
    ? await prisma.order.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { OrderItem: { select: { name: true, imageUrl: true, quantity: true } } },
      })
    : [];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-10 sm:px-6 lg:px-10">
      <p className="eyebrow text-plum dark:text-lavender">Cleanova Shop</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">
        Pesanan <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">saya.</span>
      </h1>

      {session?.user ? (
        orders.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
            <p className="font-semibold">Belum ada pesanan di akun ini.</p>
            <p className="mt-1 text-sm text-stone-500">Pesanan yang dibuat saat masuk ke akun akan muncul di sini.</p>
            <Link href="/shop" className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">Mulai belanja</Link>
          </div>
        ) : (
          <ul className="mt-10 space-y-3">
            {orders.map((o) => {
              const meta = ORDER_STATUS[o.status];
              const first = o.OrderItem[0];
              const more = o.OrderItem.length - 1;
              return (
                <li key={o.id}>
                  <Link href={`/shop/pesanan/${o.id}`} className="group flex items-center gap-4 rounded-3xl border border-stone-200/80 bg-white p-4 transition-colors hover:border-plum/40 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
                    <span className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl bg-lavender-soft dark:bg-stone-800">
                      {first && <Image src={first.imageUrl} alt="" fill sizes="64px" unoptimized={first.imageUrl.startsWith("http")} className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold">#{orderNumber(o.id)}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${TONE_BADGE[meta.tone]}`}>{meta.label}</span>
                      </span>
                      <span className="mt-1 block truncate text-sm text-stone-600 dark:text-stone-300">
                        {first ? `${first.name}${more > 0 ? ` +${more} lainnya` : ""}` : "—"}
                      </span>
                      <span className="block text-xs text-stone-400">{formatDateTimeID(o.createdAt)}</span>
                    </span>
                    <span className="hidden text-right sm:block">
                      <span className="block font-semibold tabular-nums">{formatRupiah(o.totalAmount)}</span>
                      {o.trackingNumber && <span className="block font-mono text-xs text-stone-500">{o.trackingNumber}</span>}
                    </span>
                    <svg className="h-5 w-5 flex-shrink-0 text-stone-400 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </Link>
                </li>
              );
            })}
          </ul>
        )
      ) : (
        <p className="mt-4 max-w-xl text-stone-500">
          Belanja tanpa akun? Lacak pesananmu dengan nomor pesanan dari email invoice.{" "}
          <Link href="/login" className="font-semibold text-plum underline underline-offset-4 dark:text-lavender">Masuk</Link> untuk melihat semua pesanan di akunmu.
        </p>
      )}

      <section className="mt-12 rounded-3xl bg-lavender-soft/70 p-5 sm:p-7 dark:bg-stone-900">
        <h2 className="font-semibold">{session?.user ? "Lacak pesanan tamu" : "Lacak pesanan"}</h2>
        <p className="mb-4 mt-1 text-sm text-stone-600 dark:text-stone-400">Masukkan nomor pesanan (8 karakter di email) dan email yang dipakai saat checkout.</p>
        <LookupForm />
      </section>
    </div>
  );
}
