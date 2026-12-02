"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { AdminPageHeader, EmptyRow, Pager, btn, inputCls } from "../ui";
import { useListParams, useSearchBox } from "../useListParams";
import { updateOrderStatusAction, pickupBiteshipAction, refreshTrackingAction } from "./actions";
import TrackingTimeline from "../../../components/TrackingTimeline";
import type { OrderFilter } from "../../../lib/admin-orders";
import { ORDER_STATUS, TONE_BADGE, orderNumber } from "../../../lib/order-status";
import { isTrackingProblem, trackingLabel, type TrackingInfo } from "../../../lib/tracking-info";
import type { OrderStatus } from "../../../generated/prisma/enums";

export type AdminOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  shippingCost: number;
  discountAmount: number;
  voucherCode: string | null;
  shippingName: string;
  shippingPhone: string;
  shippingEmail: string | null;
  shippingAddress: string;
  courier: string | null;
  courierService: string | null;
  trackingNumber: string | null;
  tracking: TrackingInfo | null;
  trackingCheckedAt: string | null;
  notes: string | null;
  isMember: boolean;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  paymentRemindedAt: string | null;
  customerUrl: string;
  items: { id: string; name: string; price: number; quantity: number; imageUrl: string }[];
};

const rupiah = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso));
const waNumber = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "62");

const FILTERS: { key: OrderFilter; label: string }[] = [
  { key: "TODO", label: "Perlu dikirim" },
  { key: "SHIPPED", label: "Dikirim" },
  { key: "COMPLETED", label: "Selesai" },
  { key: "PENDING", label: "Belum dibayar" },
  { key: "CANCELLED", label: "Batal" },
  { key: "ALL", label: "Semua" },
];

type Props = {
  orders: AdminOrder[];
  /** Pesanan dari ?buka=<id>, walau tidak ada di halaman daftar ini. */
  opened: AdminOrder | null;
  counts: Record<string, number>;
  filter: OrderFilter;
  query: string;
  page: number;
  pageSize: number;
  total: number;
};

export default function OrdersClient({ orders, opened, counts, filter, query, page, pageSize, total }: Props) {
  const { params, href, go, pending } = useListParams();
  const [search, setSearch] = useSearchBox(go, query);
  // Pilihan label bertahan saat pindah halaman, dan dikosongkan saat ganti tab.
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Salinan terakhir: panel tetap terisi sampai data server untuk ?buka= datang.
  const [lastOpen, setLastOpen] = useState<AdminOrder | null>(opened);

  // Panel yang terbuka dicatat di URL tanpa memuat ulang daftar, jadi datanya ikut segar setelah aksi.
  const openId = params.get("buka");
  const open = openId ? ([...orders, opened, lastOpen].find((o) => o?.id === openId) ?? null) : null;
  const setOpen = (o: AdminOrder | null) => {
    setLastOpen(o);
    window.history.replaceState(null, "", href({ buka: o?.id ?? null }));
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allVisibleSelected = orders.length > 0 && orders.every((o) => selected.has(o.id));
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const o of orders) {
        if (allVisibleSelected) next.delete(o.id);
        else next.add(o.id);
      }
      return next;
    });
  const exportQuery = new URLSearchParams({ status: filter, ...(query ? { q: query } : {}) });

  return (
    <div>
      <AdminPageHeader
        title="Pesanan"
        description="Kemas, kirim, dan pantau pembayaran. Klik pesanan untuk detail & aksi."
        actions={
          <>
            {selected.size > 0 && (
              <a href={`/cetak-label?ids=${[...selected].join(",")}`} target="_blank" className={btn.primary}>
                Cetak {selected.size} label
              </a>
            )}
            <a href={`/admin/orders/export?${exportQuery}`} className={btn.secondary}>
              Ekspor CSV
            </a>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0 xl:flex-shrink-0 [&::-webkit-scrollbar]:hidden">
          <div role="tablist" aria-label="Status pesanan" className="flex w-max gap-1 rounded-full bg-white p-1 shadow-sm">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => {
                  setSelected(new Set());
                  go({ status: f.key, hal: null });
                }}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                  filter === f.key ? "bg-ink text-white" : "text-stone-500 hover:text-ink"
                }`}
              >
                {f.label}
                <span className={`text-xs ${filter === f.key ? "opacity-60" : "text-stone-400"}`}>{counts[f.key] || 0}</span>
              </button>
            ))}
          </div>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari no. pesanan, nama, HP, email, resi…"
          aria-label="Cari pesanan"
          className={`${inputCls} xl:ml-auto xl:max-w-sm`}
        />
      </div>

      {orders.length === 0 ? (
        <EmptyRow>{counts.ALL === 0 ? "Belum ada pesanan." : "Tidak ada pesanan yang cocok."}</EmptyRow>
      ) : (
        <div className={`overflow-hidden rounded-2xl border border-stone-200/80 bg-white transition-opacity ${pending ? "opacity-60" : ""}`}>
          <div className="hidden items-center gap-4 border-b border-stone-100 bg-mist/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-500 md:flex">
            <input
              type="checkbox"
              aria-label="Pilih semua di halaman ini untuk cetak label"
              checked={allVisibleSelected}
              onChange={toggleAll}
              className="h-4 w-4 accent-plum"
            />
            <span className="w-32">Pesanan</span>
            <span className="flex-1">Pembeli & isi</span>
            <span className="w-28 text-right">Total</span>
            <span className="w-32 text-center">Status</span>
          </div>
          <ul className="divide-y divide-stone-100">
            {orders.map((o) => {
              const meta = ORDER_STATUS[o.status];
              const qty = o.items.reduce((a, it) => a + it.quantity, 0);
              return (
                <li key={o.id} className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-mist/60">
                  <input type="checkbox" aria-label={`Pilih pesanan ${orderNumber(o.id)}`} checked={selected.has(o.id)} onChange={() => toggle(o.id)} className="h-4 w-4 flex-shrink-0 accent-plum" />
                  <button type="button" onClick={() => setOpen(o)} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-left md:flex-nowrap">
                    <span className="w-32 flex-shrink-0">
                      <span className="block font-mono text-sm font-semibold">#{orderNumber(o.id)}</span>
                      <span className="block text-xs text-stone-400">{dateTime(o.createdAt)}</span>
                    </span>
                    <span className="min-w-0 flex-1 basis-48">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <span className="truncate">{o.shippingName}</span>
                        {o.isMember && <span className="rounded-full bg-lavender-soft px-1.5 text-[10px] font-bold text-plum">Member</span>}
                      </span>
                      <span className="block truncate text-xs text-stone-500">
                        {qty} barang · {o.items.map((it) => it.name).join(", ")}
                      </span>
                    </span>
                    <span className="w-28 text-sm font-semibold tabular-nums md:text-right">{rupiah(o.totalAmount)}</span>
                    <span className="md:w-32 md:text-center">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${TONE_BADGE[meta.tone]}`}>{meta.label}</span>
                      {o.status === "SHIPPED" && o.tracking && (
                        <span className={`mt-1 block text-[11px] ${isTrackingProblem(o.tracking.status) ? "font-semibold text-rose-600" : "text-stone-500"}`}>{trackingLabel(o.tracking.status)}</span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <Pager page={page} pageSize={pageSize} total={total} unit="pesanan" hrefFor={(p) => href({ hal: p > 1 ? String(p) : null, buka: null })} />

      {open && <OrderDrawer key={open.id} order={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function OrderDrawer({ order: o, onClose }: { order: AdminOrder; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState<"cancel" | "pickup" | "complete" | null>(null);
  const [shipOpen, setShipOpen] = useState(false);
  const [resi, setResi] = useState(o.trackingNumber ?? "");
  const meta = ORDER_STATUS[o.status];
  const subtotal = o.items.reduce((a, it) => a + it.price * it.quantity, 0);
  const canShip = o.status === "PACKED" || o.status === "PAID";
  const canPickup = canShip && !!o.courier && o.courier !== "flat";
  const canCancel = o.status === "PENDING" || o.status === "PAID" || o.status === "PACKED";

  const act = (fn: () => Promise<unknown>, success: string) =>
    start(async () => {
      try {
        await fn();
        toast.success(success);
        setConfirm(null);
        setShipOpen(false);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Gagal memproses.");
      }
    });

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Pesanan ${orderNumber(o.id)}`}>
      <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col bg-mist shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-stone-200 bg-white px-5 py-4">
          <div>
            <p className="font-mono text-lg font-bold">#{orderNumber(o.id)}</p>
            <p className="text-xs text-stone-500">Dibuat {dateTime(o.createdAt)}{o.paidAt ? ` · dibayar ${dateTime(o.paidAt)}` : ""}{o.status === "PENDING" && o.paymentRemindedAt ? ` · diingatkan ${dateTime(o.paymentRemindedAt)}` : ""}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${TONE_BADGE[meta.tone]}`}>{meta.label}</span>
            <button type="button" onClick={onClose} className={btn.icon} aria-label="Tutup panel">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Aksi utama */}
          {(canShip || o.status === "SHIPPED") && (
            <section className="rounded-2xl bg-plum-deep p-4 text-white">
              {canShip ? (
                shipOpen ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!resi.trim()) return void toast.error("Nomor resi wajib diisi.");
                      act(() => updateOrderStatusAction(o.id, "SHIPPED", resi), o.shippingEmail ? "Ditandai dikirim. Email resi terkirim ke pembeli." : "Ditandai dikirim.");
                    }}
                    className="space-y-3"
                  >
                    <label htmlFor="resi" className="block text-sm font-semibold">Nomor resi</label>
                    <input id="resi" autoFocus value={resi} onChange={(e) => setResi(e.target.value.toUpperCase())} className="w-full rounded-xl bg-white px-3.5 py-2.5 font-mono text-sm font-semibold tracking-wider text-ink" placeholder="JNE1234567890" />
                    <div className="flex gap-2">
                      <button type="submit" disabled={pending} className="rounded-full bg-lavender px-5 py-2 text-sm font-semibold text-plum-deep hover:bg-white disabled:opacity-50">
                        {pending ? "Menyimpan…" : "Simpan & tandai dikirim"}
                      </button>
                      <button type="button" onClick={() => setShipOpen(false)} className="rounded-full px-4 py-2 text-sm font-semibold text-white/80 hover:text-white">Batal</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="text-sm font-semibold">Siap dikirim</p>
                    <p className="mt-0.5 text-xs text-white/70">
                      {o.courier ? `${o.courier.toUpperCase()} ${o.courierService?.toUpperCase() ?? ""}` : "Kurir belum dipilih"} · ongkir {rupiah(o.shippingCost)}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {canPickup &&
                        (confirm === "pickup" ? (
                          <button type="button" disabled={pending} onClick={() => act(async () => {
                            const r = await pickupBiteshipAction(o.id);
                            if (!r.success) throw new Error(r.error || "Gagal memanggil kurir.");
                          }, o.shippingEmail ? "Kurir dipanggil, resi dibuat & dikirim ke pembeli." : "Kurir dipanggil, resi dibuat.")} className="rounded-full bg-lavender px-4 py-2 text-sm font-semibold text-plum-deep disabled:opacity-50">
                            {pending ? "Memanggil…" : "Ya, panggil kurir"}
                          </button>
                        ) : (
                          <button type="button" onClick={() => setConfirm("pickup")} className="rounded-full bg-lavender px-4 py-2 text-sm font-semibold text-plum-deep hover:bg-white">
                            Panggil kurir (Biteship)
                          </button>
                        ))}
                      <button type="button" onClick={() => setShipOpen(true)} className="rounded-full border border-white/40 px-4 py-2 text-sm font-semibold hover:border-white">
                        Input resi manual
                      </button>
                      <a href={`/cetak-label?ids=${o.id}`} target="_blank" className="rounded-full border border-white/40 px-4 py-2 text-sm font-semibold hover:border-white">
                        Cetak label
                      </a>
                    </div>
                  </>
                )
              ) : (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wider text-lavender">Resi</p>
                  <p className="mt-1 font-mono text-lg font-bold tracking-wider">{o.trackingNumber}</p>
                  <p className="text-xs text-white/70">{o.courier?.toUpperCase()} {o.courierService?.toUpperCase()}{o.shippedAt ? ` · dikirim ${dateTime(o.shippedAt)}` : ""}</p>
                  <div className="mt-3">
                    {confirm === "complete" ? (
                      <button type="button" disabled={pending} onClick={() => act(() => updateOrderStatusAction(o.id, "COMPLETED"), "Pesanan selesai.")} className="rounded-full bg-lavender px-4 py-2 text-sm font-semibold text-plum-deep disabled:opacity-50">
                        {pending ? "…" : "Ya, paket sudah sampai"}
                      </button>
                    ) : (
                      <button type="button" onClick={() => setConfirm("complete")} className="rounded-full bg-lavender px-4 py-2 text-sm font-semibold text-plum-deep hover:bg-white">
                        Tandai selesai
                      </button>
                    )}
                  </div>
                </>
              )}
            </section>
          )}

          {(o.status === "SHIPPED" || o.tracking) && (
            <section className="rounded-2xl border border-stone-200/80 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Perjalanan paket</p>
                  <p className="text-xs text-stone-500">
                    {o.completedAt ? `Selesai ${dateTime(o.completedAt)}` : o.trackingCheckedAt ? `Dicek ${dateTime(o.trackingCheckedAt)}` : "Belum pernah dicek"}
                  </p>
                </div>
                {o.status === "SHIPPED" && (
                  <button
                    type="button"
                    disabled={pending}
                    className={btn.mini}
                    onClick={() =>
                      start(async () => {
                        const r = await refreshTrackingAction(o.id).catch(() => ({ ok: false as const, error: "Gagal mengecek paket." }));
                        if (!r.ok) return void toast.error(r.error);
                        toast.success(r.completed ? "Paket sudah diterima. Pesanan ditandai selesai." : "Posisi paket diperbarui.");
                      })
                    }
                  >
                    {pending ? "Mengecek…" : "Cek sekarang"}
                  </button>
                )}
              </div>
              <div className="mt-4">
                {o.tracking ? <TrackingTimeline info={o.tracking} /> : <p className="text-sm text-stone-500">Dicek otomatis tiap sore. Pesanan selesai sendiri begitu paket diterima.</p>}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-stone-200/80 bg-white">
            <ul className="divide-y divide-stone-100">
              {o.items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 p-3">
                  <span className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl bg-lavender-soft">
                    {it.imageUrl && <Image src={it.imageUrl} alt="" fill sizes="48px" className="object-cover" unoptimized />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{it.name}</span>
                    <span className="text-xs text-stone-500">{rupiah(it.price)} × {it.quantity}</span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums">{rupiah(it.price * it.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-stone-100 p-3 text-sm">
              <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd className="tabular-nums">{rupiah(subtotal)}</dd></div>
              {o.discountAmount > 0 && <div className="flex justify-between"><dt className="text-stone-500">Voucher {o.voucherCode}</dt><dd className="tabular-nums">−{rupiah(o.discountAmount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-stone-500">Ongkir</dt><dd className="tabular-nums">{rupiah(o.shippingCost)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular-nums">{rupiah(o.totalAmount)}</dd></div>
            </dl>
          </section>

          <section className="space-y-2 rounded-2xl border border-stone-200/80 bg-white p-4 text-sm">
            <p className="font-semibold">{o.shippingName}</p>
            <p className="text-stone-500">{o.shippingPhone}{o.shippingEmail ? ` · ${o.shippingEmail}` : ""}</p>
            <p className="leading-relaxed text-stone-600">{o.shippingAddress}</p>
            {o.notes && <p className="rounded-xl bg-mist px-3 py-2 text-stone-600">Catatan: {o.notes}</p>}
            <div className="flex flex-wrap gap-2 pt-2">
              <a href={`https://wa.me/${waNumber(o.shippingPhone)}?text=${encodeURIComponent(`Halo ${o.shippingName.split(" ")[0]}, ini admin Cleanova soal pesanan #${orderNumber(o.id)}.`)}`} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
                WhatsApp pembeli
              </a>
              <a href={o.customerUrl} target="_blank" className={btn.ghost}>Halaman pembeli ↗</a>
            </div>
          </section>

          {canCancel && (
            <section className="rounded-2xl border border-rose-200/70 p-4 text-sm">
              {confirm === "cancel" ? (
                <div className="space-y-3">
                  <p className="text-rose-700">
                    {o.status === "PENDING"
                      ? "Batalkan pesanan yang belum dibayar ini?"
                      : "Pesanan ini sudah dibayar. Stok akan dikembalikan, tapi refund dana harus dilakukan manual di dashboard Midtrans."}
                  </p>
                  <div className="flex gap-2">
                    <button type="button" disabled={pending} onClick={() => act(() => updateOrderStatusAction(o.id, "CANCELLED"), "Pesanan dibatalkan.")} className={btn.danger}>
                      {pending ? "…" : "Ya, batalkan"}
                    </button>
                    <button type="button" onClick={() => setConfirm(null)} className={btn.ghost}>Tidak</button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirm("cancel")} className="font-semibold text-rose-600 hover:underline">
                  Batalkan pesanan
                </button>
              )}
            </section>
          )}

          <p className="break-all text-center font-mono text-[11px] text-stone-400">ID: {o.id}</p>
        </div>
      </aside>
    </div>
  );
}
