"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { toast } from "sonner";
import BeforeAfter from "../components/BeforeAfter";
import PhotoUpload from "../../../components/PhotoUpload";
import { Swatch } from "../components/Swatch";
import { CARE_PROFILES, careLabel, formatDateID, type JewelryType } from "../../../lib/care";
import { createGlowPostAction, deleteOwnGlowPostAction, toggleGlowReactionAction } from "./actions";

export type GlowPostDTO = {
  id: string;
  beforeUrl: string;
  afterUrl: string;
  caption: string;
  jewelryType: string;
  isFeatured: boolean;
  createdAt: string;
  author: string;
  avatar: string | null;
  isTeam: boolean;
  reactions: number;
  reacted: boolean;
  isMine: boolean;
};

export type MyPostDTO = {
  id: string;
  afterUrl: string;
  caption: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectReason: string | null;
  createdAt: string;
};

function timeAgo(iso: string, now: number) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} hari lalu`;
  return formatDateID(iso, { day: "numeric", month: "short", year: "numeric" });
}

const STATUS_BADGE: Record<MyPostDTO["status"], { label: string; cls: string }> = {
  PENDING: { label: "Menunggu ditinjau", cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200" },
  APPROVED: { label: "Tampil di galeri", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
  REJECTED: { label: "Tidak ditampilkan", cls: "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300" },
};

export default function GaleriClient({
  posts: initialPosts,
  myPosts: initialMine,
  now,
  openUpload = false,
}: {
  posts: GlowPostDTO[];
  myPosts: MyPostDTO[];
  now: number;
  openUpload?: boolean;
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [myPosts, setMyPosts] = useState(initialMine);
  const [filter, setFilter] = useState<string>("semua");
  const [sort, setSort] = useState<"baru" | "populer">("baru");
  const [uploading, setUploading] = useState(openUpload);

  // Sinkronkan saat server mengirim data baru (setelah unggah / revalidate).
  const [prevInitial, setPrevInitial] = useState(initialPosts);
  if (prevInitial !== initialPosts) {
    setPrevInitial(initialPosts);
    setPosts(initialPosts);
  }
  const [prevMine, setPrevMine] = useState(initialMine);
  if (prevMine !== initialMine) {
    setPrevMine(initialMine);
    setMyPosts(initialMine);
  }

  const counts = posts.reduce<Record<string, number>>((acc, p) => ((acc[p.jewelryType] = (acc[p.jewelryType] ?? 0) + 1), acc), {});
  const types = CARE_PROFILES.filter((p) => counts[p.key]);
  const shown = posts
    .filter((p) => filter === "semua" || p.jewelryType === filter)
    .sort((a, b) => (sort === "populer" ? b.reactions - a.reactions || +b.isFeatured - +a.isFeatured : 0));

  const react = async (post: GlowPostDTO) => {
    const optimistic = { reacted: !post.reacted, reactions: post.reactions + (post.reacted ? -1 : 1) };
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, ...optimistic } : p)));
    const res = await toggleGlowReactionAction(post.id);
    if (!res.ok) {
      setPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));
      toast.error(res.error);
    } else setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, reacted: res.data.reacted, reactions: res.data.count } : p)));
  };

  const removeMine = async (id: string) => {
    const res = await deleteOwnGlowPostAction(id);
    if (!res.ok) return toast.error(res.error);
    setMyPosts((prev) => prev.filter((p) => p.id !== id));
    setPosts((prev) => prev.filter((p) => p.id !== id));
    toast("Kiriman dihapus");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow text-amber-700 dark:text-amber-300">Galeri Kilau</p>
          <h1 className="display mt-3 text-4xl sm:text-5xl text-ink dark:text-white">
            Bukti <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">kinclongnya.</span>
          </h1>
          <p className="mt-3 leading-relaxed text-stone-500 dark:text-stone-400">Hasil sebelum dan sesudah dari sesama member Circle. Geser fotonya untuk melihat bedanya.</p>
        </div>
        <button type="button" onClick={() => setUploading(true)} className="inline-flex items-center gap-2 self-start rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink sm:self-auto">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
          Unggah hasilmu
        </button>
      </header>

      {myPosts.some((p) => p.status !== "APPROVED") && (
        <section aria-label="Kirimanmu" className="rounded-3xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900 sm:p-5">
          <h2 className="text-sm font-semibold">Kirimanmu</h2>
          <ul className="mt-3 space-y-2">
            {myPosts
              .filter((p) => p.status !== "APPROVED")
              .map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl bg-lavender-soft">
                    <Image src={p.afterUrl} alt="" fill unoptimized sizes="48px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[p.status].cls}`}>{STATUS_BADGE[p.status].label}</span>
                    <span className="mt-0.5 block truncate text-xs text-stone-500 dark:text-stone-400">
                      {p.status === "REJECTED" && p.rejectReason ? `Alasan: ${p.rejectReason}` : p.caption || `Dikirim ${timeAgo(p.createdAt, now)}`}
                    </span>
                  </span>
                  <button type="button" onClick={() => removeMine(p.id)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40">
                    Hapus
                  </button>
                </li>
              ))}
          </ul>
        </section>
      )}

      {posts.length === 0 ? (
        <section className="overflow-hidden rounded-[2rem] border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900">
          <div className="grid items-center gap-8 p-6 sm:p-10 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Jadilah yang <span className="font-serif italic font-normal text-plum dark:text-lavender">pertama.</span>
              </h2>
              <p className="mt-3 leading-relaxed text-stone-500 dark:text-stone-400">Foto perhiasanmu sebelum dibersihkan, rawat dengan Cleanova, lalu foto lagi dari sudut yang sama. Kirimanmu tampil setelah ditinjau tim Cleanova.</p>
              <ol className="mt-5 space-y-2 text-sm text-stone-600 dark:text-stone-300">
                {["Foto sebelum, di tempat yang terang", "Rendam, sikat, bilas", "Foto sesudah dari sudut yang sama"].map((t, i) => (
                  <li key={t} className="flex items-center gap-3">
                    <span className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-full bg-lavender-soft font-serif italic text-plum dark:bg-stone-800 dark:text-lavender">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
              <button type="button" onClick={() => setUploading(true)} className="mt-7 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">
                Unggah hasilmu
              </button>
            </div>
            <div aria-hidden="true" className="relative mx-auto grid w-full max-w-sm grid-cols-2 overflow-hidden rounded-3xl">
              <div className="relative aspect-[4/5]" style={{ background: "linear-gradient(140deg,#8d8a83 0%,#5f5c57 55%,#77736b 100%)" }}>
                <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">Sebelum</span>
              </div>
              <div className="relative aspect-[4/5]" style={{ background: "linear-gradient(140deg,#ffffff 0%,#c9ccd6 40%,#f4f5f9 65%,#aeb2bd 100%)" }}>
                <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-plum">Sesudah</span>
                <svg className="absolute bottom-6 right-6 h-10 w-10 text-white drop-shadow" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" /></svg>
              </div>
              <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white" />
              <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-plum shadow-lg">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15 4.5 12l3.75-3M15.75 9l3.75 3-3.75 3" /></svg>
              </span>
            </div>
          </div>
        </section>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
              <div className="flex w-max gap-2">
                {[{ key: "semua", label: "Semua", n: posts.length }, ...types.map((t) => ({ key: t.key, label: t.short, n: counts[t.key] }))].map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={filter === c.key}
                    onClick={() => setFilter(c.key)}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      filter === c.key ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-white text-stone-600 hover:text-ink dark:bg-stone-900 dark:text-stone-300"
                    }`}
                  >
                    {c.label} <span className="ml-1 text-xs opacity-60">{c.n}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="inline-flex self-start rounded-full bg-white p-1 text-sm dark:bg-stone-900" role="group" aria-label="Urutkan">
              {(
                [
                  ["baru", "Terbaru"],
                  ["populer", "Paling kinclong"],
                ] as const
              ).map(([k, label]) => (
                <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)} className={`rounded-full px-4 py-1.5 font-medium transition-colors ${sort === k ? "bg-lavender-soft text-plum dark:bg-stone-800 dark:text-lavender" : "text-stone-500"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => (
              <li key={p.id} className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900">
                <div className="relative">
                  <BeforeAfter before={p.beforeUrl} after={p.afterUrl} alt={p.caption || careLabel(p.jewelryType)} />
                  {p.isFeatured && (
                    <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-plum px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white shadow">
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" /></svg>
                      Pilihan Cleanova
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <span className="relative h-9 w-9 flex-shrink-0 overflow-hidden rounded-full bg-lavender-soft dark:bg-stone-800">
                      {p.isTeam ? (
                        <span className="grid h-full w-full place-items-center bg-plum text-xs font-semibold text-white">C</span>
                      ) : p.avatar ? (
                        <Image src={`/avatar/${p.avatar}`} alt="" fill sizes="36px" className="object-contain p-0.5" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {p.author}
                        {p.isMine && <span className="ml-1.5 text-xs font-normal text-stone-400">(kamu)</span>}
                      </span>
                      <span className="block text-xs text-stone-500 dark:text-stone-400">
                        {careLabel(p.jewelryType, true)} · {timeAgo(p.createdAt, now)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => react(p)}
                      aria-pressed={p.reacted}
                      aria-label={p.reacted ? "Batal kinclong" : "Kinclong!"}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-all active:scale-90 ${
                        p.reacted ? "bg-plum text-white dark:bg-lavender dark:text-ink" : "bg-lavender-soft text-plum hover:bg-lavender dark:bg-stone-800 dark:text-lavender"
                      }`}
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" /></svg>
                      {p.reactions > 0 ? p.reactions : "Kinclong"}
                    </button>
                  </div>
                  {p.caption && <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">{p.caption}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {uploading && (
        <UploadDialog
          onClose={() => {
            setUploading(false);
            if (openUpload) window.history.replaceState(null, "", "/dashboard/galeri");
          }}
          onDone={(status) => {
            setUploading(false);
            if (openUpload) window.history.replaceState(null, "", "/dashboard/galeri");
            toast.success(status === "APPROVED" ? "Postingan tampil di galeri" : "Terima kasih! Kirimanmu sedang ditinjau", {
              description: status === "APPROVED" ? undefined : "Kamu bisa melihat statusnya di bagian Kirimanmu.",
            });
          }}
        />
      )}
    </div>
  );
}

function UploadDialog({ onClose, onDone }: { onClose: () => void; onDone: (status: "PENDING" | "APPROVED") => void }) {
  const [beforeUrl, setBeforeUrl] = useState("");
  const [afterUrl, setAfterUrl] = useState("");
  const [type, setType] = useState<JewelryType | null>(null);
  const [caption, setCaption] = useState("");
  const [allowRepost, setAllowRepost] = useState(true);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = () =>
    startTransition(async () => {
      const res = await createGlowPostAction({ beforeUrl, afterUrl, caption, jewelryType: type ?? "lainnya", allowRepost });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      onDone(res.data.status);
    });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="upload-title">
      <button type="button" aria-label="Tutup" onClick={onClose} className="absolute inset-0 bg-ink/50 backdrop-blur-sm" />
      <div className="relative flex max-h-[92svh] w-full max-w-xl flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl dark:bg-stone-900 sm:rounded-[1.75rem]">
        <div className="flex items-center justify-between border-b border-stone-200/80 px-6 py-4 dark:border-stone-800">
          <h2 id="upload-title" className="text-lg font-semibold">Unggah hasil before–after</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-9 w-9 place-items-center rounded-full hover:bg-stone-100 dark:hover:bg-stone-800">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-3">
            <PhotoUpload value={beforeUrl} onChange={setBeforeUrl} folder="galeri" label="Sebelum" aspect="aspect-[4/5]" placeholder="Foto sebelum dibersihkan" />
            <PhotoUpload value={afterUrl} onChange={setAfterUrl} folder="galeri" label="Sesudah" aspect="aspect-[4/5]" placeholder="Foto sesudah dibersihkan" />
          </div>
          <p className="-mt-3 text-xs text-stone-500 dark:text-stone-400">Tips: foto dari sudut dan cahaya yang sama supaya perbedaannya terlihat jelas.</p>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-600 dark:text-stone-300">Jenis</legend>
            <div className="flex flex-wrap gap-2">
              {CARE_PROFILES.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={type === p.key}
                  onClick={() => setType(p.key)}
                  className={`inline-flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-medium transition-colors ${
                    type === p.key ? "border-plum bg-lavender-soft/70 dark:border-lavender dark:bg-stone-800" : "border-stone-200 hover:border-stone-300 dark:border-stone-700"
                  }`}
                >
                  <Swatch type={p.key} size={20} />
                  {p.short}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="block">
            <span className="mb-1.5 flex justify-between text-sm font-medium text-stone-600 dark:text-stone-300">
              Cerita singkat (opsional)
              <span className="text-xs font-normal text-stone-400">{caption.length}/280</span>
            </span>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={280}
              rows={3}
              placeholder="mis. Cincin perak warisan nenek yang sudah hitam, direndam 10 menit langsung putih lagi!"
              className="w-full resize-none rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60 dark:border-stone-700 dark:bg-stone-950 dark:focus:ring-amber-900/40"
            />
          </label>

          <label className="flex cursor-pointer items-start gap-3 text-sm text-stone-600 dark:text-stone-300">
            <input type="checkbox" checked={allowRepost} onChange={(e) => setAllowRepost(e.target.checked)} className="mt-0.5 h-4 w-4 rounded accent-plum" />
            <span>Boleh dibagikan ulang di Instagram & TikTok Cleanova (namamu akan dicantumkan).</span>
          </label>
          <p className="rounded-2xl bg-mist px-4 py-3 text-xs leading-relaxed text-stone-500 dark:bg-stone-800/60 dark:text-stone-400">
            Kiriman tampil setelah ditinjau tim Cleanova. Pastikan foto tidak memuat wajah orang lain atau informasi pribadi.
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t border-stone-200/80 px-6 py-4 dark:border-stone-800">
          <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">Batal</button>
          <button type="button" onClick={submit} disabled={pending || !beforeUrl || !afterUrl || !type} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-plum disabled:opacity-40 dark:bg-white dark:text-ink">
            {pending ? "Mengirim…" : "Kirim"}
          </button>
        </div>
      </div>
    </div>
  );
}

