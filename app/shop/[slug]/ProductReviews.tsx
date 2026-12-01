"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import PhotoUpload from "../../../components/PhotoUpload";
import { CARE_PROFILES } from "../../../lib/care";
import type { ReviewDTO, ReviewSummary } from "../../../lib/reviews";
import { deleteOwnReviewAction, submitReviewAction } from "./review-actions";

const STAR = "M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.3 4.01a1 1 0 0 0 .95.69h4.21c.97 0 1.37 1.24.59 1.81l-3.4 2.47a1 1 0 0 0-.37 1.12l1.3 4.01c.3.92-.75 1.69-1.54 1.12l-3.4-2.47a1 1 0 0 0-1.18 0l-3.4 2.47c-.79.57-1.84-.2-1.54-1.12l1.3-4.01a1 1 0 0 0-.37-1.12L2.4 9.44c-.78-.57-.38-1.81.59-1.81h4.2a1 1 0 0 0 .96-.69l1.3-4.01Z";
const dateID = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));

function StarRow({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex" aria-label={`${value} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} className={`${size} ${i <= Math.round(value) ? "text-amber-500" : "text-stone-300 dark:text-stone-700"}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

export default function ProductReviews({
  productId,
  productSlug,
  summary,
  reviews,
  isLoggedIn,
  eligible,
  mine,
}: {
  productId: string;
  productSlug: string;
  summary: ReviewSummary;
  reviews: ReviewDTO[];
  isLoggedIn: boolean;
  eligible: boolean;
  mine: { rating: number; text: string; photoUrl: string | null; hidden: boolean } | null;
}) {
  const [writing, setWriting] = useState(false);
  const [withPhotoOnly, setWithPhotoOnly] = useState(false);
  const shown = withPhotoOnly ? reviews.filter((r) => r.photoUrl) : reviews;
  const photoCount = reviews.filter((r) => r.photoUrl).length;

  return (
    <section id="ulasan" className="mt-20 scroll-mt-24 border-t border-stone-200/80 pt-12 dark:border-stone-800">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="text-2xl font-semibold tracking-tight">
            Ulasan <span className="font-serif font-normal italic text-plum dark:text-lavender">pembeli</span>
          </h2>
          {summary.count > 0 ? (
            <div className="mt-5 rounded-3xl bg-white p-5 dark:bg-stone-900">
              <div className="flex items-end gap-3">
                <span className="text-5xl font-semibold tracking-tight">{summary.average.toFixed(1)}</span>
                <span className="pb-1.5">
                  <StarRow value={summary.average} />
                  <span className="block text-xs text-stone-500">{summary.count} ulasan terverifikasi</span>
                </span>
              </div>
              <ul className="mt-4 space-y-1.5">
                {[5, 4, 3, 2, 1].map((r) => {
                  const n = summary.distribution[r - 1];
                  const pct = summary.count ? (n / summary.count) * 100 : 0;
                  return (
                    <li key={r} className="flex items-center gap-2 text-xs text-stone-500">
                      <span className="w-3 text-right">{r}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                        <span className="block h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-6 text-right tabular-nums">{n}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-stone-500">Belum ada ulasan dari pembeli di toko ini. Ulasan hanya bisa ditulis oleh pembeli yang pesanannya sudah dikirim.</p>
          )}

          <div className="mt-5">
            {eligible ? (
              mine && !writing ? (
                <div className="rounded-2xl border border-stone-200/80 p-4 text-sm dark:border-stone-800">
                  <p className="font-semibold">Ulasanmu {mine.hidden && <span className="text-xs font-normal text-rose-600">(disembunyikan admin)</span>}</p>
                  <div className="mt-1"><StarRow value={mine.rating} /></div>
                  <button type="button" onClick={() => setWriting(true)} className="mt-2 block font-semibold text-plum hover:underline dark:text-lavender">Ubah ulasan</button>
                </div>
              ) : !writing ? (
                <button type="button" onClick={() => setWriting(true)} className="w-full rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">
                  Tulis ulasan
                </button>
              ) : null
            ) : !isLoggedIn ? (
              <p className="text-sm text-stone-500">
                Sudah beli produk ini?{" "}
                <Link href={`/login?callbackUrl=/shop/${productSlug}%23ulasan`} className="font-semibold text-plum underline underline-offset-4 dark:text-lavender">Masuk</Link> untuk menulis ulasan.
              </p>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-8">
          {writing && eligible && <ReviewForm productId={productId} initial={mine} onDone={() => setWriting(false)} />}

          {photoCount > 0 && (
            <div className="mb-4 flex gap-2">
              <button type="button" onClick={() => setWithPhotoOnly(false)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${!withPhotoOnly ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-white text-stone-600 dark:bg-stone-900 dark:text-stone-300"}`}>
                Semua ({reviews.length})
              </button>
              <button type="button" onClick={() => setWithPhotoOnly(true)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${withPhotoOnly ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-white text-stone-600 dark:bg-stone-900 dark:text-stone-300"}`}>
                Dengan foto ({photoCount})
              </button>
            </div>
          )}

          {shown.length > 0 && (
            <ul className="divide-y divide-stone-200/80 dark:divide-stone-800">
              {shown.map((r) => (
                <li key={r.id} className="flex gap-4 py-5 first:pt-0">
                  <span className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-full bg-lavender-soft dark:bg-stone-800">
                    <Image src={`/avatar/${r.avatar || "1.png"}`} alt="" fill sizes="40px" className="object-contain p-1" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold">{r.author}{r.isMine && <span className="font-normal text-stone-400"> (kamu)</span>}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                        Pembelian terverifikasi
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <StarRow value={r.rating} size="h-3.5 w-3.5" />
                      <span className="text-xs text-stone-400">{dateID(r.createdAt)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-stone-700 dark:text-stone-200">{r.text}</p>
                    {r.photoUrl && (
                      <a href={r.photoUrl} target="_blank" rel="noopener noreferrer" className="relative mt-3 block h-28 w-28 overflow-hidden rounded-xl bg-lavender-soft">
                        <Image src={r.photoUrl} alt={`Foto dari ${r.author}`} fill unoptimized sizes="112px" className="object-cover transition-transform hover:scale-105" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function ReviewForm({ productId, initial, onDone }: { productId: string; initial: { rating: number; text: string; photoUrl: string | null } | null; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(initial?.text ?? "");
  const [photo, setPhoto] = useState(initial?.photoUrl ?? "");
  const [shareGlow, setShareGlow] = useState(false);
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [type, setType] = useState("perak");
  const LABELS = ["", "Kecewa", "Kurang", "Cukup", "Bagus", "Suka banget!"];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return void toast.error("Pilih jumlah bintang dulu.");
    if (text.trim().length < 10) return void toast.error("Ceritakan sedikit lagi (minimal 10 karakter).");
    if (shareGlow && (!before || !after)) return void toast.error("Unggah foto sebelum & sesudah untuk Galeri Kilau, atau matikan opsinya.");
    start(async () => {
      const res = await submitReviewAction({
        productId,
        rating,
        text,
        photoUrl: photo || null,
        glow: shareGlow ? { beforeUrl: before, afterUrl: after, jewelryType: type } : null,
      }).catch(() => ({ ok: false as const, error: "Gagal menyimpan ulasan." }));
      if (!res.ok) return void toast.error(res.error);
      toast.success(
        res.glow === "PENDING" ? "Terima kasih! Ulasan tampil, foto before–after menunggu ditinjau di Galeri Kilau." : res.glow === "SKIPPED" ? "Ulasan tersimpan. Foto Galeri belum terkirim (masih ada kiriman yang menunggu)." : "Terima kasih atas ulasanmu!"
      );
      onDone();
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="mb-8 rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
      <p className="font-semibold">{initial ? "Ubah ulasanmu" : "Bagaimana produknya?"}</p>
      <div className="mt-3 flex items-center gap-3">
        <div role="radiogroup" aria-label="Rating" className="flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={`${i} bintang`} onClick={() => setRating(i)} onMouseEnter={() => setHover(i)} className="p-0.5">
              <svg className={`h-8 w-8 transition-colors ${i <= (hover || rating) ? "text-amber-500" : "text-stone-300 dark:text-stone-700"}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d={STAR} />
              </svg>
            </button>
          ))}
        </div>
        <span className="text-sm font-medium text-stone-500">{LABELS[hover || rating]}</span>
      </div>

      <label htmlFor="review-text" className="mt-4 block text-sm font-medium">Ceritakan pengalamanmu</label>
      <textarea
        id="review-text"
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 600))}
        rows={4}
        placeholder="Dipakai untuk perhiasan apa? Bagaimana hasilnya?"
        className="mt-1.5 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm focus:border-plum/40 focus:outline-none focus:ring-2 focus:ring-lavender/50 dark:border-stone-700 dark:bg-stone-800"
      />
      <p className="mt-1 text-right text-xs text-stone-400">{text.length}/600</p>

      <div className="mt-2 flex flex-wrap items-start gap-4">
        <PhotoUpload value={photo} onChange={setPhoto} folder="ulasan" label="Foto (opsional)" className="w-28" placeholder="Tambah foto" />
        <label className="flex max-w-sm flex-1 cursor-pointer items-start gap-3 rounded-2xl bg-lavender-soft/60 p-3 text-sm dark:bg-stone-800">
          <input type="checkbox" checked={shareGlow} onChange={(e) => setShareGlow(e.target.checked)} className="mt-0.5 h-4 w-4 accent-plum" />
          <span>
            <span className="font-semibold">Bagikan juga ke Galeri Kilau</span>
            <span className="block text-xs text-stone-500">Unggah foto sebelum & sesudah. Tampil setelah ditinjau tim Cleanova.</span>
          </span>
        </label>
      </div>

      {shareGlow && (
        <div className="mt-4 grid gap-4 rounded-2xl border border-dashed border-stone-300 p-4 sm:grid-cols-3 dark:border-stone-700">
          <PhotoUpload value={before} onChange={setBefore} folder="galeri" label="Sebelum" />
          <PhotoUpload value={after} onChange={setAfter} folder="galeri" label="Sesudah" />
          <label className="text-sm">
            <span className="font-medium">Jenis barang</span>
            <select value={type} onChange={(e) => setType(e.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm dark:border-stone-700 dark:bg-stone-900">
              {CARE_PROFILES.map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {initial ? (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await deleteOwnReviewAction(productId).catch(() => ({ ok: false as const, error: "Gagal menghapus." }));
                if (!res.ok) return void toast.error(res.error);
                toast.success("Ulasan dihapus.");
                onDone();
                router.refresh();
              })
            }
            className="text-sm font-semibold text-rose-600 hover:underline"
          >
            Hapus ulasan
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" onClick={onDone} className="rounded-full px-5 py-2.5 text-sm font-semibold text-stone-500 hover:text-ink dark:hover:text-white">Batal</button>
          <button type="submit" disabled={pending} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-plum disabled:opacity-50 dark:bg-white dark:text-ink">
            {pending ? "Menyimpan…" : "Kirim ulasan"}
          </button>
        </div>
      </div>
    </form>
  );
}
