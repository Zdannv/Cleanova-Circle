"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { addArticleAction, updateArticleAction, deleteArticleAction, setArticleFeaturedAction, type ActionResult } from "../actions";
import MediaUploadField from "../MediaUploadField";
import { AdminPageHeader, Badge, EmptyRow, Field, Switch, btn, inputCls } from "../ui";
import { uploadMedia } from "../../../lib/upload-client";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, VIDEO_TYPES } from "../../../lib/upload-rules";
import { mediaMarkdown, youTubeId } from "../../../lib/article-media";
import { stripMarkdown } from "../../../lib/utils";

const MarkdownPreview = dynamic(() => import("../../dashboard/articles/MarkdownContent"), { ssr: false });

type Article = {
  id: string;
  title: string;
  slug: string;
  coverImage: string;
  excerpt: string;
  content: string;
  tag: string;
  isFeatured: boolean;
  createdAt: string;
};

type Draft = { title: string; tag: string; excerpt: string; coverImage: string; content: string; isFeatured: boolean };
const emptyDraft: Draft = { title: "", tag: "Tips & Trik", excerpt: "", coverImage: "", content: "", isFeatured: false };

function htmlToMarkdown(html: string): string {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "\n\n# $1\n\n")
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "\n\n## $1\n\n")
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "\n\n### $1\n\n")
    .replace(/<h4[^>]*>(.*?)<\/h4>/gi, "\n\n#### $1\n\n")
    .replace(/<(strong|b)[^>]*>(.*?)<\/\1>/gi, " **$2** ")
    .replace(/<(em|i)[^>]*>(.*?)<\/\1>/gi, " *$2* ")
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "\n- $1")
    .replace(/<\/?(ul|ol)[^>]*>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<p[^>]*>(.*?)<\/p>/gi, "\n\n$1\n\n")
    .replace(/<div[^>]*>(.*?)<\/div>/gi, "\n\n$1\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const TOOLBAR = [
  { label: "H2", before: "\n## ", after: "\n", placeholder: "Subjudul" },
  { label: "H3", before: "\n### ", after: "\n", placeholder: "Subjudul kecil" },
  { label: "B", before: "**", after: "**", placeholder: "teks tebal" },
  { label: "I", before: "*", after: "*", placeholder: "teks miring" },
  { label: "• List", before: "\n- ", after: "", placeholder: "poin" },
  { label: "1. List", before: "\n1. ", after: "", placeholder: "langkah" },
  { label: "❝ Kutipan", before: "\n> ", after: "\n", placeholder: "kutipan" },
  { label: "Link", before: "[", after: "](https://)", placeholder: "teks link" },
];

const handle = (res: ActionResult, ok: string) => {
  if (res.ok) toast.success(ok);
  else toast.error(res.error);
  return res.ok;
};

export default function ArticlesManager({ articles, openNew }: { articles: Article[]; openNew: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Article | null>(null);
  const [open, setOpen] = useState(openNew);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [docxLoading, setDocxLoading] = useState(false);
  const docxRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  // Posisi kursor saat tombol media ditekan (dialog file membuat textarea kehilangan fokus).
  const caretRef = useRef<[number, number] | null>(null);
  const [mediaBusy, setMediaBusy] = useState<"image" | "video" | null>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const tags = useMemo(() => Array.from(new Set(articles.map((a) => a.tag).filter(Boolean))), [articles]);
  const filtered = articles.filter((a) => !query.trim() || a.title.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (openNew) router.replace("/admin/articles");
  }, [openNew, router]);

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyDraft);
    setTab("write");
    setOpen(true);
  };
  const openEdit = (a: Article) => {
    setEditing(a);
    setDraft({ title: a.title, tag: a.tag, excerpt: a.excerpt, coverImage: a.coverImage, content: a.content, isFeatured: a.isFeatured });
    setTab("write");
    setOpen(true);
  };

  // Sisipkan sintaks Markdown di posisi kursor.
  const insert = (before: string, after = "", placeholder = "teks") => {
    const el = textRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const selected = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + selected + after + value.slice(e);
    set("content", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  };

  const rememberCaret = () => {
    const el = textRef.current;
    caretRef.current = el ? [el.selectionStart, el.selectionEnd] : null;
  };

  // Sisipkan media sebagai paragraf sendiri, lalu pilih teks keterangannya supaya langsung bisa diganti.
  const insertMedia = (src: string, caption: string) => {
    const el = textRef.current;
    const [s0, e0] = caretRef.current ?? [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER];
    caretRef.current = null;
    const block = mediaMarkdown(src, caption);
    let capStart = 0;
    setDraft((d) => {
      const s = Math.min(s0, d.content.length);
      const e = Math.min(Math.max(e0, s), d.content.length);
      const before = d.content.slice(0, s);
      const after = d.content.slice(e);
      const lead = !before ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
      const tail = after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
      capStart = s + lead.length + 2;
      return { ...d, content: before + lead + block + tail + after };
    });
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(capStart, capStart + caption.length);
    });
  };

  const uploadInline = async (e: React.ChangeEvent<HTMLInputElement>, kind: "image" | "video") => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const types = kind === "image" ? IMAGE_TYPES : VIDEO_TYPES;
    const max = kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
    if (!types[file.type]) return void toast.error(kind === "image" ? "Pilih gambar JPG, PNG, WEBP, GIF, atau AVIF." : "Pilih video MP4, WEBM, atau MOV.");
    if (file.size > max) return void toast.error(kind === "image" ? "Ukuran gambar maksimal 5 MB." : "Ukuran video maksimal 50 MB.");
    setMediaBusy(kind);
    const id = toast.loading(kind === "image" ? "Mengunggah gambar…" : "Mengunggah video…");
    try {
      const url = await uploadMedia(file, "articles", file.type);
      insertMedia(url, kind === "image" ? "Keterangan gambar" : "Keterangan video");
      toast.success(kind === "image" ? "Gambar disisipkan. Ganti keterangannya, ya." : "Video disisipkan. Ganti keterangannya, ya.", { id });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunggah.", { id });
    } finally {
      setMediaBusy(null);
    }
  };

  const insertYouTube = () => {
    rememberCaret();
    const link = window.prompt("Tempel link video YouTube (youtube.com/watch?v=… atau youtu.be/…):");
    if (!link) return;
    const id = youTubeId(link);
    if (!id) return void toast.error("Itu bukan link video YouTube.");
    insertMedia(`https://youtu.be/${id}`, "Keterangan video");
  };

  const importDocx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (docxRef.current) docxRef.current.value = "";
    if (!file) return;
    setDocxLoading(true);
    try {
      const mammoth = await import("mammoth");
      const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
      set("content", htmlToMarkdown(result.value));
      setTab("preview");
      toast.success("Dokumen berhasil diimpor.");
    } catch {
      toast.error("Gagal membaca file .docx.");
    } finally {
      setDocxLoading(false);
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(draft).forEach(([k, v]) => fd.set(k, String(v)));
    startTransition(async () => {
      const res = editing ? await updateArticleAction(editing.id, fd) : await addArticleAction(fd);
      if (handle(res, editing ? "Artikel diperbarui." : "Artikel dipublikasikan.")) {
        setOpen(false);
        router.refresh();
      }
    });
  };

  const remove = (a: Article) => {
    if (!confirm(`Hapus artikel "${a.title}"?`)) return;
    startTransition(async () => {
      if (handle(await deleteArticleAction(a.id), "Artikel dihapus.")) {
        if (editing?.id === a.id) setOpen(false);
        router.refresh();
      }
    });
  };

  const words = stripMarkdown(draft.content).split(/\s+/).filter(Boolean).length;

  return (
    <>
      <AdminPageHeader
        title="Artikel"
        description="Bacaan untuk member. Artikel bertanda spotlight tampil di carousel beranda komunitas."
        actions={<button type="button" onClick={openCreate} className={btn.primary}>+ Tulis artikel</button>}
      />

      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari judul artikel…" className={`${inputCls} mb-4 sm:max-w-xs`} aria-label="Cari artikel" />

      {filtered.length === 0 ? (
        <EmptyRow>{articles.length === 0 ? "Belum ada artikel." : "Tidak ada artikel yang cocok."}</EmptyRow>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a) => (
            <li key={a.id} className="group overflow-hidden rounded-2xl border border-stone-200/80 bg-white">
              <button type="button" onClick={() => openEdit(a)} className="relative block aspect-[16/10] w-full bg-lavender-soft">
                {a.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.coverImage} alt="" className="h-full w-full object-cover" loading="lazy" />
                )}
                {a.isFeatured && <span className="absolute left-3 top-3 rounded-full bg-plum px-2.5 py-1 text-[11px] font-semibold text-white">★ Spotlight</span>}
              </button>
              <div className="p-4">
                <Badge tone="brand">{a.tag}</Badge>
                <button type="button" onClick={() => openEdit(a)} className="mt-2 block text-left">
                  <p className="line-clamp-2 font-semibold leading-snug hover:text-plum">{a.title}</p>
                </button>
                <p className="mt-1 text-xs text-stone-400">{new Date(a.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
                <div className="mt-3 flex flex-wrap items-center gap-0.5 border-t border-stone-100 pt-3">
                  <button type="button" className={btn.mini} onClick={() => openEdit(a)}>Edit</button>
                  <button
                    type="button"
                    className={btn.mini}
                    disabled={isPending}
                    onClick={() => startTransition(async () => { if (handle(await setArticleFeaturedAction(a.id, !a.isFeatured), a.isFeatured ? "Dihapus dari spotlight." : "Ditampilkan di spotlight.")) router.refresh(); })}
                  >
                    {a.isFeatured ? "Lepas spotlight" : "Spotlight"}
                  </button>
                  <Link href={`/dashboard/articles/${a.slug}`} target="_blank" className={btn.mini}>Lihat ↗</Link>
                  <button type="button" className={`${btn.mini} ml-auto hover:text-rose-600`} disabled={isPending} onClick={() => remove(a)}>Hapus</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={editing ? "Edit artikel" : "Tulis artikel"}>
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <form onSubmit={save} className="absolute inset-y-0 right-0 flex w-full max-w-4xl flex-col bg-mist shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
              <h2 className="text-lg font-semibold">{editing ? "Edit artikel" : "Tulis artikel"}</h2>
              <button type="button" onClick={() => setOpen(false)} className={btn.icon} aria-label="Tutup panel">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
                <div className="space-y-5">
                  <Field label="Judul" htmlFor="a-title">
                    <input id="a-title" value={draft.title} onChange={(e) => set("title", e.target.value)} required className={`${inputCls} text-base font-semibold`} placeholder="Mis. 5 kesalahan saat membersihkan perak" />
                  </Field>

                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex rounded-full bg-stone-200/70 p-1" role="tablist">
                        {(["write", "preview"] as const).map((t) => (
                          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t ? "bg-white text-ink shadow-sm" : "text-stone-500"}`}>
                            {t === "write" ? "Tulis" : "Pratinjau"}
                          </button>
                        ))}
                      </div>
                      <button type="button" onClick={() => docxRef.current?.click()} disabled={docxLoading} className={btn.secondary}>
                        {docxLoading ? "Mengimpor…" : "Import .docx"}
                      </button>
                      <input ref={docxRef} type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" onChange={importDocx} />
                    </div>

                    {tab === "write" ? (
                      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-200/60">
                        <div className="flex flex-wrap gap-1 border-b border-stone-100 px-2 py-1.5">
                          {TOOLBAR.map((b) => (
                            <button key={b.label} type="button" onClick={() => insert(b.before, b.after, b.placeholder)} className="rounded-md px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100">
                              {b.label}
                            </button>
                          ))}
                          <span aria-hidden="true" className="mx-1 my-1 w-px bg-stone-200" />
                          <button
                            type="button"
                            disabled={!!mediaBusy}
                            onClick={() => {
                              rememberCaret();
                              imageRef.current?.click();
                            }}
                            className="rounded-md bg-lavender-soft px-2.5 py-1 text-xs font-semibold text-plum hover:bg-lavender disabled:opacity-50"
                          >
                            {mediaBusy === "image" ? "Mengunggah…" : "+ Gambar"}
                          </button>
                          <button
                            type="button"
                            disabled={!!mediaBusy}
                            onClick={() => {
                              rememberCaret();
                              videoRef.current?.click();
                            }}
                            className="rounded-md bg-lavender-soft px-2.5 py-1 text-xs font-semibold text-plum hover:bg-lavender disabled:opacity-50"
                          >
                            {mediaBusy === "video" ? "Mengunggah…" : "+ Video"}
                          </button>
                          <button type="button" onClick={insertYouTube} className="rounded-md bg-lavender-soft px-2.5 py-1 text-xs font-semibold text-plum hover:bg-lavender">
                            + YouTube
                          </button>
                          <input ref={imageRef} type="file" accept={Object.keys(IMAGE_TYPES).join(",")} className="hidden" onChange={(e) => uploadInline(e, "image")} />
                          <input ref={videoRef} type="file" accept={Object.keys(VIDEO_TYPES).join(",")} className="hidden" onChange={(e) => uploadInline(e, "video")} />
                        </div>
                        <textarea
                          ref={textRef}
                          value={draft.content}
                          onChange={(e) => set("content", e.target.value)}
                          rows={18}
                          className="block w-full resize-y bg-transparent px-4 py-3 font-mono text-sm text-ink focus:outline-none"
                          placeholder={"Tulis isi artikel di sini…\n\n## Subjudul\nParagraf biasa, **tebal**, *miring*\n- poin daftar"}
                        />
                      </div>
                    ) : (
                      <div className="min-h-[420px] rounded-xl border border-stone-200 bg-white px-5 py-4">
                        {draft.content.trim() ? <MarkdownPreview content={draft.content} /> : <p className="text-sm text-stone-400">Belum ada isi.</p>}
                      </div>
                    )}
                    <p className="mt-1.5 text-xs text-stone-400">
                      {words} kata · ± {Math.max(1, Math.round(words / 200))} menit baca · Taruh kursor di tempat yang diinginkan, lalu tekan + Gambar / + Video / + YouTube untuk menyisipkan media di tengah artikel.
                    </p>
                  </div>
                </div>

                <aside className="space-y-5">
                  <MediaUploadField label="Cover" accept="image" folder="articles" aspect="aspect-[16/10]" value={draft.coverImage} onChange={(url) => set("coverImage", url)} />
                  <Field label="Tag" htmlFor="a-tag">
                    <input id="a-tag" list="article-tags" value={draft.tag} onChange={(e) => set("tag", e.target.value)} className={inputCls} />
                    <datalist id="article-tags">
                      {tags.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </Field>
                  <Field label="Ringkasan" htmlFor="a-ex" hint="1–2 kalimat untuk kartu artikel & carousel.">
                    <textarea id="a-ex" rows={4} value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} className={`${inputCls} resize-y`} />
                  </Field>
                  <Switch label="Spotlight beranda" description="Tampil di carousel member." checked={draft.isFeatured} onChange={(v) => set("isFeatured", v)} />
                </aside>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-stone-200 bg-white px-5 py-4">
              {editing ? <button type="button" onClick={() => remove(editing)} className={btn.danger} disabled={isPending}>Hapus</button> : <span />}
              <div className="flex gap-2">
                <button type="button" onClick={() => setOpen(false)} className={btn.secondary}>Batal</button>
                <button type="submit" disabled={isPending || !draft.title.trim() || !draft.coverImage || !draft.content.trim()} className={btn.primary}>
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
