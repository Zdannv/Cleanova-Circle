"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  addVideoAction,
  updateVideoAction,
  deleteVideoAction,
  setVideoFeaturedAction,
  createCategoryAction,
  renameCategoryAction,
  deleteCategoryAction,
  type ActionResult,
} from "../actions";
import MediaUploadField from "../MediaUploadField";
import { AdminPageHeader, Badge, Card, EmptyRow, Field, Switch, btn, inputCls } from "../ui";
import { formatDuration, getVideoThumbnail, getYouTubeId, isFileVideo } from "../../../lib/video";

export type AdminVideo = {
  id: string;
  title: string;
  description: string;
  url: string;
  categoryId: string | null;
  categoryName: string | null;
  toolsNeeded: string[];
  isFeatured: boolean;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  isVertical: boolean;
  createdAt: string;
  likes: number;
  comments: number;
};

type Category = { id: string; name: string; count: number };

type Draft = {
  source: "upload" | "youtube";
  url: string;
  title: string;
  description: string;
  categoryId: string;
  tools: string;
  thumbnailUrl: string;
  durationSeconds: string;
  isVertical: boolean;
  isFeatured: boolean;
};

const emptyDraft: Draft = {
  source: "upload",
  url: "",
  title: "",
  description: "",
  categoryId: "",
  tools: "",
  thumbnailUrl: "",
  durationSeconds: "",
  isVertical: true,
  isFeatured: false,
};

function toDraft(v: AdminVideo): Draft {
  return {
    source: getYouTubeId(v.url) && !isFileVideo(v.url) ? "youtube" : "upload",
    url: v.url,
    title: v.title,
    description: v.description,
    categoryId: v.categoryId ?? "",
    tools: v.toolsNeeded.join(", "),
    thumbnailUrl: v.thumbnailUrl ?? "",
    durationSeconds: v.durationSeconds ? String(v.durationSeconds) : "",
    isVertical: v.isVertical,
    isFeatured: v.isFeatured,
  };
}

function handleResult(res: ActionResult, success: string) {
  if (res.ok) toast.success(success);
  else toast.error(res.error);
  return res.ok;
}

export default function VideosManager({ videos, categories, openNew }: { videos: AdminVideo[]; categories: Category[]; openNew: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<AdminVideo | null>(null);
  const [panelOpen, setPanelOpen] = useState(openNew);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [newCategory, setNewCategory] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  useEffect(() => {
    if (openNew) router.replace("/admin/videos");
  }, [openNew, router]);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanelOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter(
      (v) => (!filter || (filter === "none" ? !v.categoryId : v.categoryId === filter)) && (!q || v.title.toLowerCase().includes(q) || v.description.toLowerCase().includes(q))
    );
  }, [videos, query, filter]);

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyDraft);
    setPanelOpen(true);
  };
  const openEdit = (v: AdminVideo) => {
    setEditing(v);
    setDraft(toDraft(v));
    setPanelOpen(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.set("title", draft.title);
    fd.set("description", draft.description);
    fd.set("url", draft.url);
    fd.set("categoryId", draft.categoryId);
    fd.set("toolsNeeded", draft.tools);
    fd.set("thumbnailUrl", draft.source === "youtube" && !draft.thumbnailUrl ? "" : draft.thumbnailUrl);
    fd.set("durationSeconds", draft.durationSeconds);
    fd.set("isVertical", String(draft.isVertical));
    fd.set("isFeatured", String(draft.isFeatured));
    startTransition(async () => {
      const res = editing ? await updateVideoAction(editing.id, fd) : await addVideoAction(fd);
      if (handleResult(res, editing ? "Video diperbarui." : "Video ditambahkan.")) {
        setPanelOpen(false);
        router.refresh();
      }
    });
  };

  const remove = (v: AdminVideo) => {
    if (!confirm(`Hapus "${v.title}"? Like, komentar, catatan, dan progres member di video ini ikut terhapus.`)) return;
    startTransition(async () => {
      if (handleResult(await deleteVideoAction(v.id), "Video dihapus.")) {
        if (editing?.id === v.id) setPanelOpen(false);
        router.refresh();
      }
    });
  };

  const toggleFeatured = (v: AdminVideo) =>
    startTransition(async () => {
      if (handleResult(await setVideoFeaturedAction(v.id, !v.isFeatured), v.isFeatured ? "Dihapus dari spotlight." : "Ditampilkan di spotlight.")) router.refresh();
    });

  const addCategory = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      if (handleResult(await createCategoryAction(newCategory), "Kategori ditambahkan.")) {
        setNewCategory("");
        router.refresh();
      }
    });
  };

  const youtubeThumb = draft.source === "youtube" ? getVideoThumbnail({ url: draft.url }) : null;
  const previewThumb = draft.thumbnailUrl || youtubeThumb;

  return (
    <>
      <AdminPageHeader
        title="Video"
        description="Konten pustaka video komunitas. Video bertanda spotlight tampil besar di beranda member."
        actions={
          <button type="button" onClick={openCreate} className={btn.primary}>
            + Tambah video
          </button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari judul atau deskripsi…" className={`${inputCls} sm:max-w-xs`} aria-label="Cari video" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputCls} sm:max-w-[220px]`} aria-label="Filter kategori">
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.count})
            </option>
          ))}
          <option value="none">Tanpa kategori</option>
        </select>
        <p className="self-center text-sm text-stone-500 sm:ml-auto">{filtered.length} dari {videos.length} video</p>
      </div>

      {filtered.length === 0 ? (
        <EmptyRow>{videos.length === 0 ? "Belum ada video. Klik “Tambah video” untuk mulai." : "Tidak ada video yang cocok."}</EmptyRow>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900">
          {filtered.map((v) => {
            const thumb = getVideoThumbnail(v);
            return (
              <li key={v.id} className="flex items-center gap-4 border-b border-stone-100 p-3 last:border-0 dark:border-stone-800 sm:p-4">
                <button type="button" onClick={() => openEdit(v)} className={`relative flex-shrink-0 overflow-hidden rounded-xl bg-lavender-soft dark:bg-stone-800 ${v.isVertical ? "h-24 w-[54px]" : "h-[54px] w-24"}`} aria-label={`Edit ${v.title}`}>
                  {thumb && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => openEdit(v)} className="block max-w-full text-left">
                    <p className="line-clamp-2 font-semibold leading-snug hover:text-plum dark:hover:text-lavender">{v.title}</p>
                  </button>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                    {v.categoryName ? <Badge tone="brand">{v.categoryName}</Badge> : <Badge>Tanpa kategori</Badge>}
                    <span>{isFileVideo(v.url) ? "MP4" : "YouTube"}{v.isVertical ? " · vertikal" : ""}</span>
                    {formatDuration(v.durationSeconds) && <span>{formatDuration(v.durationSeconds)}</span>}
                    <span>♥ {v.likes} · 💬 {v.comments}</span>
                  </div>
                </div>
                <div className="flex flex-shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleFeatured(v)}
                    disabled={isPending}
                    title={v.isFeatured ? "Hapus dari spotlight" : "Tampilkan di spotlight"}
                    aria-pressed={v.isFeatured}
                    className={`hidden rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:inline-flex ${v.isFeatured ? "bg-plum text-white" : "border border-stone-200 text-stone-500 hover:border-plum hover:text-plum dark:border-stone-700"}`}
                  >
                    ★ Spotlight
                  </button>
                  <button type="button" onClick={() => openEdit(v)} className={btn.ghost}>Edit</button>
                  <button type="button" onClick={() => remove(v)} disabled={isPending} className={`${btn.icon} hover:text-rose-600`} aria-label={`Hapus ${v.title}`}>
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Kategori */}
      <Card title="Kategori" description="Dipakai sebagai filter di pustaka video member." className="mt-8">
        <form onSubmit={addCategory} className="flex gap-2">
          <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Nama kategori baru, mis. Tutorial" className={inputCls} aria-label="Nama kategori baru" />
          <button type="submit" disabled={!newCategory.trim() || isPending} className={btn.primary}>Tambah</button>
        </form>
        <ul className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
          {categories.length === 0 && <li className="py-3 text-sm text-stone-500">Belum ada kategori.</li>}
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2.5">
              {renaming?.id === c.id ? (
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    startTransition(async () => {
                      if (handleResult(await renameCategoryAction(c.id, renaming.name), "Kategori diganti nama.")) {
                        setRenaming(null);
                        router.refresh();
                      }
                    });
                  }}
                >
                  <input autoFocus value={renaming.name} onChange={(e) => setRenaming({ id: c.id, name: e.target.value })} className={inputCls} aria-label="Nama kategori" />
                  <button type="submit" className={btn.primary} disabled={isPending}>Simpan</button>
                  <button type="button" className={btn.ghost} onClick={() => setRenaming(null)}>Batal</button>
                </form>
              ) : (
                <>
                  <span className="flex-1 text-sm font-medium">{c.name}</span>
                  <span className="text-xs text-stone-400">{c.count} video</span>
                  <button type="button" className={btn.ghost} onClick={() => setRenaming({ id: c.id, name: c.name })}>Ubah</button>
                  <button
                    type="button"
                    className={`${btn.ghost} hover:text-rose-600`}
                    disabled={isPending}
                    onClick={() => {
                      if (!confirm(`Hapus kategori "${c.name}"? ${c.count} video akan menjadi tanpa kategori.`)) return;
                      startTransition(async () => {
                        if (handleResult(await deleteCategoryAction(c.id), "Kategori dihapus.")) router.refresh();
                      });
                    }}
                  >
                    Hapus
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {/* Panel editor */}
      {panelOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={editing ? "Edit video" : "Tambah video"}>
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/40" onClick={() => setPanelOpen(false)} />
          <form onSubmit={save} className="absolute inset-y-0 right-0 flex w-full max-w-2xl flex-col bg-mist shadow-2xl dark:bg-stone-950">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="text-lg font-semibold">{editing ? "Edit video" : "Tambah video"}</h2>
              <button type="button" onClick={() => setPanelOpen(false)} className={btn.icon} aria-label="Tutup panel">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
              {/* Sumber */}
              <div>
                <div className="inline-flex rounded-full bg-stone-200/70 p-1 dark:bg-stone-800" role="tablist" aria-label="Sumber video">
                  {(["upload", "youtube"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="tab"
                      aria-selected={draft.source === s}
                      onClick={() => setDraft((d) => ({ ...d, source: s, url: d.source === s ? d.url : "", thumbnailUrl: d.source === s ? d.thumbnailUrl : "", isVertical: s === "upload" ? d.isVertical : false }))}
                      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${draft.source === s ? "bg-white text-ink shadow-sm dark:bg-stone-900 dark:text-white" : "text-stone-500"}`}
                    >
                      {s === "upload" ? "Upload MP4" : "Link YouTube"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_180px]">
                <div className="space-y-5">
                  {draft.source === "upload" ? (
                    <MediaUploadField
                      label="File video"
                      accept="video"
                      folder="videos"
                      aspect={draft.isVertical ? "aspect-[4/5]" : "aspect-video"}
                      value={draft.url}
                      onChange={(url) => set("url", url)}
                      onVideoMeta={(m) =>
                        setDraft((d) => ({
                          ...d,
                          thumbnailUrl: m.poster || d.thumbnailUrl,
                          durationSeconds: m.duration ? String(m.duration) : d.durationSeconds,
                          isVertical: m.vertical,
                        }))
                      }
                    />
                  ) : (
                    <Field label="Link YouTube" htmlFor="yt" hint="Mendukung youtube.com/watch, youtu.be, dan YouTube Shorts.">
                      <input
                        id="yt"
                        value={draft.url}
                        onChange={(e) => {
                          const url = e.target.value.trim();
                          setDraft((d) => ({ ...d, url, isVertical: url.includes("/shorts/") }));
                        }}
                        placeholder="https://www.youtube.com/watch?v=…"
                        className={inputCls}
                      />
                    </Field>
                  )}

                  <Field label="Judul" htmlFor="title">
                    <input id="title" value={draft.title} onChange={(e) => set("title", e.target.value)} required className={inputCls} placeholder="Mis. Cara membersihkan kalung perak" />
                  </Field>
                  <Field label="Deskripsi" htmlFor="desc" hint="Ringkas: apa yang dipelajari member dari video ini.">
                    <textarea id="desc" rows={4} value={draft.description} onChange={(e) => set("description", e.target.value)} className={`${inputCls} resize-y`} />
                  </Field>
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-medium text-stone-700 dark:text-stone-300">Pratinjau</span>
                  <div className={`relative overflow-hidden rounded-2xl bg-lavender-soft dark:bg-stone-800 ${draft.isVertical ? "aspect-[9/16]" : "aspect-video"}`}>
                    {previewThumb && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewThumb} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-lavender">{categories.find((c) => c.id === draft.categoryId)?.name ?? "Kategori"}</p>
                      <p className="mt-0.5 line-clamp-3 text-xs font-semibold">{draft.title || "Judul video"}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Kategori" htmlFor="cat">
                  <select id="cat" value={draft.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={inputCls}>
                    <option value="">Tanpa kategori</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Durasi (detik)" htmlFor="dur" hint={draft.source === "upload" ? "Terisi otomatis saat upload." : "Opsional."}>
                  <input id="dur" inputMode="numeric" value={draft.durationSeconds} onChange={(e) => set("durationSeconds", e.target.value.replace(/\D/g, ""))} className={inputCls} placeholder="mis. 45" />
                </Field>
              </div>

              <Field label="Yang dibutuhkan" htmlFor="tools" hint="Pisahkan dengan koma. Tampil sebagai daftar di halaman video.">
                <input id="tools" value={draft.tools} onChange={(e) => set("tools", e.target.value)} className={inputCls} placeholder="Cleanova Jewelry Cleaner, Sikat lembut, Mangkuk" />
              </Field>

              <MediaUploadField
                label="Thumbnail / poster"
                accept="image"
                folder="videos"
                aspect={draft.isVertical ? "aspect-[4/5]" : "aspect-video"}
                compact
                value={draft.thumbnailUrl}
                onChange={(url) => set("thumbnailUrl", url)}
                hint={draft.source === "youtube" ? "Opsional — kosongkan untuk memakai thumbnail YouTube." : "Dibuat otomatis dari video; ganti jika ingin cover lain."}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Switch label="Video vertikal (9:16)" description="Untuk Reels/Shorts/TikTok." checked={draft.isVertical} onChange={(v) => set("isVertical", v)} />
                <Switch label="Spotlight beranda" description="Tampil besar di beranda member." checked={draft.isFeatured} onChange={(v) => set("isFeatured", v)} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-stone-200 bg-white px-5 py-4 dark:border-stone-800 dark:bg-stone-900">
              {editing ? (
                <button type="button" onClick={() => remove(editing)} className={btn.danger} disabled={isPending}>Hapus</button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => setPanelOpen(false)} className={btn.secondary}>Batal</button>
                <button type="submit" disabled={isPending || !draft.url || !draft.title.trim()} className={btn.primary}>
                  {isPending ? "Menyimpan…" : editing ? "Simpan perubahan" : "Publikasikan"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
