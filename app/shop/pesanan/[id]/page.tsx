import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../api/auth/[...nextauth]/route";
import prisma from "../../../../lib/prisma";
import { syncOrderPaymentStatus } from "../../../../lib/orders";
import { verifyOrderToken } from "../../../../lib/sign";
import { formatRupiah } from "../../../../lib/shop";
import { getContact, waLink } from "../../../../lib/contact";
import { ORDER_STATUS, TONE_BADGE, formatDateTimeID, orderNumber, paymentDeadline } from "../../../../lib/order-status";
import { PAGE_REFRESH_MS, refreshTracking } from "../../../../lib/tracking";
import { readTrackingInfo } from "../../../../lib/tracking-info";
import TrackingTimeline from "../../../../components/TrackingTimeline";
import CopyButton from "../CopyButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Status pesanan · Cleanova Shop", robots: { index: false } };

const STEPS = [
  { key: "PAID", label: "Dibayar" },
  { key: "PACKED", label: "Dikemas" },
  { key: "SHIPPED", label: "Dikirim" },
  { key: "COMPLETED", label: "Selesai" },
] as const;
const STEP_INDEX: Record<string, number> = { PENDING: -1, PAID: 0, PACKED: 1, SHIPPED: 2, COMPLETED: 3 };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  const session = await getServerSession(authOptions);

  const found = await prisma.order.findUnique({ where: { id }, select: { id: true, userId: true, status: true } });
  const allowed =
    !!found && (verifyOrderToken(id, t) || (!!session?.user?.id && found.userId === session.user.id) || session?.user?.role === "ADMIN");
  if (!found || !allowed) notFound();

  // Pesanan yang masih menunggu: tanya status terbaru ke Midtrans (webhook bisa terlambat).
  if (found.status === "PENDING") await syncOrderPaymentStatus(id).catch(() => null);
  // Yang sedang dikirim: perbarui posisi paket dari Biteship (paling sering tiap 3 jam).
  else if (found.status === "SHIPPED") await refreshTracking(id, PAGE_REFRESH_MS);

  const [order, contact] = await Promise.all([
    prisma.order.findUniqueOrThrow({ where: { id }, include: { OrderItem: { include: { Product: { select: { slug: true } } } } } }),
    getContact(),
  ]);

  const meta = ORDER_STATUS[order.status];
  const number = orderNumber(order.id);
  const subtotal = order.OrderItem.reduce((a, it) => a + it.price * it.quantity, 0);
  const tracking = readTrackingInfo(order.trackingInfo);
  const stepIdx = STEP_INDEX[order.status] ?? -1;
  // eslint-disable-next-line react-hooks/purity -- dihitung sekali per request di server
  const now = Date.now();
  const deadline = paymentDeadline(order.createdAt);
  const canPay = order.status === "PENDING" && !!order.paymentUrl && deadline.getTime() > now;
  const justPaid = order.status === "PACKED" && !!order.paidAt && now - order.paidAt.getTime() < 30 * 60 * 1000;
  const canReview = !!session?.user?.id && session.user.id === order.userId && (order.status === "SHIPPED" || order.status === "COMPLETED");
  const help = waLink(contact, `Halo admin Cleanova, saya mau tanya pesanan #${number}.`);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 lg:px-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-stone-500">
        <Link href="/shop" className="hover:text-ink">Toko</Link>
        <span aria-hidden="true">/</span>
        <Link href="/shop/pesanan" className="hover:text-ink">Pesanan</Link>
        <span aria-hidden="true">/</span>
        <span className="font-mono">#{number}</span>
      </nav>

      {/* Hero status */}
      <section className={`relative overflow-hidden rounded-[2rem] p-6 sm:p-10 ${order.status === "CANCELLED" ? "bg-stone-200/70" : "bg-plum-deep text-white"}`}>
        {order.status !== "CANCELLED" && <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lavender/25 blur-3xl" />}
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <p className={`eyebrow ${order.status === "CANCELLED" ? "text-stone-500" : "text-lavender"}`}>Pesanan #{number}</p>
            <h1 className="display mt-3 text-3xl sm:text-5xl">
              {justPaid ? (
                <>Terima kasih, <span className="font-serif italic font-normal text-lavender">{order.shippingName.split(" ")[0]}.</span></>
              ) : order.status === "PENDING" ? (
                <>Menunggu <span className="font-serif italic font-normal text-lavender">pembayaran.</span></>
              ) : (
                meta.label
              )}
            </h1>
            <p className={`mt-3 leading-relaxed ${order.status === "CANCELLED" ? "text-stone-600" : "text-white/75"}`}>
              {justPaid ? "Pembayaranmu sudah kami terima. Invoice dikirim ke email, dan pesanan langsung kami kemas." : meta.hint}
            </p>
          </div>
          <span className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ${TONE_BADGE[meta.tone]}`}>{meta.label}</span>
        </div>

        {order.status === "PENDING" && (
          <div className="relative mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            {canPay ? (
              <a href={order.paymentUrl!} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-ink hover:bg-lavender">
                Lanjutkan pembayaran
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" /></svg>
              </a>
            ) : null}
            <p className="text-sm text-white/70">Bayar sebelum <b className="text-white">{formatDateTimeID(deadline)}</b> — setelah itu pesanan otomatis batal.</p>
          </div>
        )}

        {order.status !== "PENDING" && order.status !== "CANCELLED" && (
          <ol className="relative mt-10 grid grid-cols-4 gap-2">
            {STEPS.map((step, i) => {
              const done = i <= stepIdx;
              const date = step.key === "PAID" ? order.paidAt : step.key === "SHIPPED" ? order.shippedAt : step.key === "COMPLETED" ? order.completedAt : null;
              return (
                <li key={step.key} className="relative">
                  <span className={`block h-1.5 rounded-full ${done ? "bg-lavender" : "bg-white/15"}`} />
                  <span className={`mt-3 flex items-center gap-1.5 text-xs font-semibold sm:text-sm ${done ? "text-white" : "text-white/45"}`}>
                    {done && (
                      <svg className="h-3.5 w-3.5 flex-shrink-0 text-lavender" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                    )}
                    {step.label}
                  </span>
                  {date && <span className="mt-0.5 hidden text-[11px] text-white/50 sm:block">{formatDateTimeID(date)}</span>}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {order.trackingNumber && (
            <section className="rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6">
              <p className="eyebrow text-plum">Nomor resi</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xl font-bold tracking-wider">{order.trackingNumber}</p>
                  {order.courier && (
                    <p className="mt-1 text-sm text-stone-500">
                      {order.courier.toUpperCase()} {order.courierService?.toUpperCase()}
                    </p>
                  )}
                </div>
                <CopyButton text={order.trackingNumber} label="Salin resi" />
              </div>
              {tracking ? (
                <div className="mt-6 border-t border-stone-100 pt-6">
                  <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-sm font-semibold">Perjalanan paket</h2>
                    {order.trackingCheckedAt && <p className="text-xs text-stone-400">Dicek {formatDateTimeID(order.trackingCheckedAt)}</p>}
                  </div>
                  <TrackingTimeline info={tracking} />
                  {tracking.link && (
                    <a href={tracking.link} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex text-sm font-semibold text-plum underline underline-offset-4">
                      Buka pelacakan kurir
                    </a>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-xs text-stone-400">Lacak di situs atau aplikasi kurir dengan nomor resi ini.</p>
              )}
            </section>
          )}

          <section className="rounded-3xl border border-stone-200/80 bg-white">
            <h2 className="border-b border-stone-200/80 px-5 py-4 text-sm font-semibold sm:px-6">Isi pesanan</h2>
            <ul className="divide-y divide-stone-100">
              {order.OrderItem.map((it) => (
                <li key={it.id} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                  <span className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-lavender-soft">
                    <Image src={it.imageUrl} alt="" fill sizes="64px" unoptimized={it.imageUrl.startsWith("http")} className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    {it.Product?.slug ? (
                      <Link href={`/shop/${it.Product.slug}`} className="block truncate font-medium hover:text-plum">{it.name}</Link>
                    ) : (
                      <span className="block truncate font-medium">{it.name}</span>
                    )}
                    <span className="block text-sm text-stone-500">{it.quantity} × {formatRupiah(it.price)}</span>
                    {canReview && it.Product?.slug && (
                      <Link href={`/shop/${it.Product.slug}#ulasan`} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-plum hover:underline">
                        ★ Tulis ulasan
                      </Link>
                    )}
                  </span>
                  <span className="font-semibold tabular-nums">{formatRupiah(it.price * it.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-stone-200/80 px-5 py-4 text-sm sm:px-6">
              <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd className="tabular-nums">{formatRupiah(subtotal)}</dd></div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between"><dt className="text-stone-500">Voucher {order.voucherCode}</dt><dd className="tabular-nums text-plum">−{formatRupiah(order.discountAmount)}</dd></div>
              )}
              <div className="flex justify-between"><dt className="text-stone-500">Ongkir</dt><dd className="tabular-nums">{formatRupiah(order.shippingCost)}</dd></div>
              <div className="flex justify-between border-t border-stone-100 pt-3 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatRupiah(order.totalAmount)}</dd></div>
            </dl>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-2">
          <section className="rounded-3xl border border-stone-200/80 bg-white p-5 text-sm sm:p-6">
            <h2 className="font-semibold">Pengiriman</h2>
            <p className="mt-3 font-medium">{order.shippingName}</p>
            <p className="text-stone-500">{order.shippingPhone}</p>
            <p className="mt-2 leading-relaxed text-stone-600">{order.shippingAddress}</p>
            {order.notes && <p className="mt-3 rounded-xl bg-stone-50 px-3 py-2 text-stone-500">Catatan: {order.notes}</p>}
            <div className="mt-4 flex justify-between border-t border-stone-100 pt-4 text-stone-500">
              <span>Dipesan</span>
              <span>{formatDateTimeID(order.createdAt)}</span>
            </div>
          </section>

          <section className="rounded-3xl bg-lavender-soft/70 p-5 sm:p-6">
            <h2 className="font-semibold">Butuh bantuan?</h2>
            <p className="mt-1 text-sm text-stone-600">Sebutkan nomor pesanan <b className="font-mono">#{number}</b> saat menghubungi kami.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={help} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-plum">
                Chat WhatsApp
              </a>
              <Link href="/kebijakan/pengembalian" className="inline-flex items-center rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold hover:border-ink">
                Kebijakan retur
              </Link>
            </div>
          </section>

          {order.status === "COMPLETED" || order.status === "SHIPPED" ? (
            <Link href="/dashboard/cek-kilau" className="group block rounded-3xl bg-plum p-5 text-white sm:p-6">
              <p className="eyebrow text-lavender">Cleanova Circle</p>
              <p className="mt-2 font-semibold">Pakai produkmu dengan tepat</p>
              <p className="mt-1 text-sm text-white/70">Cek Kilau memberi langkah rawat sesuai jenis & kondisi perhiasanmu.</p>
            </Link>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
