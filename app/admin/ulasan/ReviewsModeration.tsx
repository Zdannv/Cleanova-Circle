"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminPageHeader, Badge, EmptyRow, btn, inputCls } from "../ui";
import { deleteReviewAction, setReviewHiddenAction } from "./actions";

export type AdminReview = {
  id: string;
  rating: number;
  text: string;
  photoUrl: string | null;
  hidden: boolean;
  createdAt: string;
  author: string;
  contact: string;
  product: string;
  productSlug: string;
};

const dateID = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));

export default function ReviewsModeration({ reviews }: { reviews: AdminReview[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | "low" | "hidden">("all");
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return reviews.filter((r) => {
      if (tab === "low" && r.rating > 3) return false;
      if (tab === "hidden" && !r.hidden) return false;
      return !s || [r.text, r.author, r.product, r.contact].some((f) => f.toLowerCase().includes(s));
    });
  }, [reviews, q, tab]);

  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const res = await fn().catch(() => ({ ok: false, error: "Gagal memproses." }));
      setConfirmDel(null);
      if (!res.ok) return void toast.error(res.error ?? "Gagal.");
      toast.success(ok);
      router.refresh();
    });

  return (
    <div>
      <AdminPageHeader title="Ulasan" description="Ulasan pembeli terverifikasi langsung tampil di halaman produk. Sembunyikan yang spam, kasar, atau berisi data pribadi." />

      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-500">Total ulasan</p>
          <p className="mt-1 text-2xl font-semibold">{reviews.length}</p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-500">Rata-rata</p>
          <p className="mt-1 text-2xl font-semibold">{avg ? `${avg.toFixed(1)} ★` : "—"}</p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-500">Bintang ≤ 3</p>
          <p className="mt-1 text-2xl font-semibold">{reviews.filter((r) => r.rating <= 3).length}</p>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex w-max gap-1 rounded-full bg-white p-1 shadow-sm dark:bg-stone-900">
          {([["all", "Semua"], ["low", "Perlu perhatian"], ["hidden", "Disembunyikan"]] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full px-3.5 py-2 text-sm font-semibold ${tab === k ? "bg-ink text-white dark:bg-white dark:text-ink" : "text-stone-500"}`}>
              {label}
            </button>
          ))}
        </div>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari isi ulasan, nama, produk…" aria-label="Cari ulasan" className={`${inputCls} sm:ml-auto sm:max-w-xs`} />
      </div>

      {list.length === 0 ? (
        <EmptyRow>{reviews.length === 0 ? "Belum ada ulasan. Pembeli bisa menulis ulasan setelah pesanannya dikirim." : "Tidak ada ulasan yang cocok."}</EmptyRow>
      ) : (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id} className={`flex gap-4 rounded-2xl border bg-white p-4 dark:bg-stone-900 ${r.hidden ? "border-dashed border-stone-300 opacity-70 dark:border-stone-700" : "border-stone-200/80 dark:border-stone-800"}`}>
              {r.photoUrl && (
                <a href={r.photoUrl} target="_blank" rel="noopener noreferrer" className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-lavender-soft">
                  <Image src={r.photoUrl} alt="" fill unoptimized sizes="64px" className="object-cover" />
                </a>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className="font-semibold text-amber-600">{"★".repeat(r.rating)}<span className="text-stone-300 dark:text-stone-700">{"★".repeat(5 - r.rating)}</span></span>
                  <span className="font-semibold">{r.author}</span>
                  {r.contact && <span className="text-xs text-stone-400">{r.contact}</span>}
                  {r.hidden && <Badge tone="danger">Disembunyikan</Badge>}
                  <span className="text-xs text-stone-400">· {dateID(r.createdAt)}</span>
                </div>
                <a href={`/shop/${r.productSlug}#ulasan`} target="_blank" className="text-xs font-medium text-plum hover:underline dark:text-lavender">{r.product}</a>
                <p className="mt-1 whitespace-pre-line break-words text-sm text-stone-700 dark:text-stone-200">{r.text}</p>
              </div>
              <div className="flex flex-shrink-0 flex-col items-end gap-1 self-start">
                <button type="button" className={btn.mini} disabled={pending} onClick={() => run(() => setReviewHiddenAction(r.id, !r.hidden), r.hidden ? "Ulasan ditampilkan." : "Ulasan disembunyikan.")}>
                  {r.hidden ? "Tampilkan" : "Sembunyikan"}
                </button>
                {confirmDel === r.id ? (
                  <button type="button" className={btn.danger} disabled={pending} onClick={() => run(() => deleteReviewAction(r.id), "Ulasan dihapus.")}>Ya, hapus</button>
                ) : (
                  <button type="button" className={`${btn.mini} hover:text-rose-600`} onClick={() => setConfirmDel(r.id)}>Hapus</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
