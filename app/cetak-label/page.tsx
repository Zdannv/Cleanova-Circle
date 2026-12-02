import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import prisma from "../../lib/prisma";
import { getContact, formatPhoneDisplay } from "../../lib/contact";
import { orderNumber, formatDateTimeID } from "../../lib/order-status";
import Wordmark from "../../components/Wordmark";
import PrintButton from "./PrintButton";

export const metadata: Metadata = { title: "Cetak label · Admin Cleanova", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Label pengiriman + packing slip, siap cetak di A4 (4 label per halaman). Di luar AdminShell agar bersih saat dicetak. */
export default async function PrintLabelsPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") redirect("/dashboard");

  const { ids = "" } = await searchParams;
  const idList = ids.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 200);
  const [orders, contact] = await Promise.all([
    prisma.order.findMany({ where: { id: { in: idList } }, include: { OrderItem: true }, orderBy: { createdAt: "asc" } }),
    getContact(),
  ]);
  const sender = formatPhoneDisplay(contact.whatsappNumber);

  return (
    <div className="min-h-screen bg-stone-100 p-6 text-ink print:bg-white print:p-0">
      <style>{`@page { size: A4; margin: 8mm; } @media print { .no-print { display: none !important; } }`}</style>
      <div className="no-print mx-auto mb-6 flex max-w-[190mm] flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600">{orders.length} label · ukuran A4, 2 kolom</p>
        <PrintButton />
      </div>

      {orders.length === 0 ? (
        <p className="no-print text-center text-stone-500">Tidak ada pesanan dipilih.</p>
      ) : (
        <div className="mx-auto grid max-w-[190mm] grid-cols-2 gap-[4mm]">
          {orders.map((o) => (
            <article key={o.id} className="flex flex-col rounded-md border-2 border-dashed border-stone-400 bg-white p-[5mm] text-[11px] leading-snug [break-inside:avoid]">
              <header className="flex items-start justify-between gap-2 border-b border-stone-300 pb-2">
                <Wordmark className="text-[12px] text-ink" />
                <div className="text-right">
                  <p className="font-mono text-[13px] font-bold">#{orderNumber(o.id)}</p>
                  <p className="text-[9px] text-stone-500">{formatDateTimeID(o.createdAt)}</p>
                </div>
              </header>

              <div className="mt-2 rounded bg-stone-100 px-2 py-1.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-stone-500">Kurir</p>
                <p className="text-[14px] font-bold">
                  {o.courier?.toUpperCase() ?? "—"} {o.courierService?.toUpperCase() ?? ""}
                </p>
                {o.trackingNumber && <p className="font-mono text-[13px] font-bold tracking-wider">Resi: {o.trackingNumber}</p>}
              </div>

              <div className="mt-2">
                <p className="text-[9px] font-bold uppercase tracking-wider text-stone-500">Penerima</p>
                <p className="text-[14px] font-bold">{o.shippingName}</p>
                <p className="font-semibold">{o.shippingPhone}</p>
                <p className="mt-0.5">{o.shippingAddress}</p>
              </div>

              <div className="mt-2">
                <p className="text-[9px] font-bold uppercase tracking-wider text-stone-500">Pengirim</p>
                <p>Cleanova{sender ? ` · ${sender}` : ""}</p>
              </div>

              <div className="mt-2 border-t border-stone-300 pt-2">
                <p className="text-[9px] font-bold uppercase tracking-wider text-stone-500">Isi paket</p>
                <ul className="mt-1 space-y-0.5">
                  {o.OrderItem.map((it) => (
                    <li key={it.id} className="flex justify-between gap-2">
                      <span>☐ {it.name}</span>
                      <span className="font-bold">×{it.quantity}</span>
                    </li>
                  ))}
                </ul>
                {o.notes && <p className="mt-1.5 italic">Catatan: {o.notes}</p>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
