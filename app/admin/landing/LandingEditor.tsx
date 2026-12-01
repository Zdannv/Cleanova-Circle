"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveLandingAction, resetLandingSectionsAction } from "../actions";
import MediaUploadField from "../MediaUploadField";
import { AdminPageHeader, Card, Field, btn, inputCls } from "../ui";
import { DEFAULT_TEXTS, type LandingSections, type LandingTextKey } from "../../../lib/landing";

type Texts = Record<LandingTextKey, string>;

const SECTIONS = [
  { id: "hero", label: "Hero" },
  { id: "strip", label: "Strip keunggulan" },
  { id: "lookbook", label: "Lookbook" },
  { id: "steps", label: "Cara pakai" },
  { id: "reels", label: "Reels komunitas" },
  { id: "circle", label: "Cleanova Circle" },
  { id: "cares", label: "Cleanova Cares" },
  { id: "store", label: "Tersedia di" },
  { id: "cta", label: "Penutup" },
  { id: "links", label: "Link & kontak" },
];

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export default function LandingEditor({
  initialTexts,
  initialSections,
  hasCustomSections,
}: {
  initialTexts: Texts;
  initialSections: LandingSections;
  hasCustomSections: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [texts, setTexts] = useState<Texts>(initialTexts);
  const [s, setS] = useState<LandingSections>(initialSections);
  const [dirty, setDirty] = useState(false);
  const [newChip, setNewChip] = useState("");

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const text = (key: LandingTextKey) => ({
    value: texts[key],
    placeholder: DEFAULT_TEXTS[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setTexts((t) => ({ ...t, [key]: e.target.value }));
      setDirty(true);
    },
  });

  /** Ubah bagian `sections` secara imutabel. */
  const update = (fn: (draft: LandingSections) => void) => {
    setS((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setDirty(true);
  };

  const save = () =>
    startTransition(async () => {
      const res = await saveLandingAction({ texts, sections: s });
      if (res.ok) {
        toast.success("Landing page tersimpan. Perubahan sudah tampil di website.");
        setDirty(false);
        router.refresh();
      } else toast.error(res.error);
    });

  const resetMedia = () => {
    if (!confirm("Kembalikan semua foto, video & teks section ke bawaan? Teks hero/Circle/penutup tidak berubah.")) return;
    startTransition(async () => {
      const res = await resetLandingSectionsAction();
      if (res.ok) {
        toast.success("Section dikembalikan ke bawaan.");
        window.location.reload();
      } else toast.error(res.error);
    });
  };

  return (
    <>
      <AdminPageHeader
        title="Landing Page"
        description="Ubah teks, foto, dan video di halaman depan. Kolom kosong otomatis memakai teks bawaan (terlihat abu-abu)."
        actions={
          <>
            <Link href="/" target="_blank" className={btn.secondary}>Lihat landing ↗</Link>
            <button type="button" onClick={save} disabled={isPending || !dirty} className={btn.primary}>
              {isPending ? "Menyimpan…" : "Simpan perubahan"}
            </button>
          </>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[180px_minmax(0,1fr)]">
        <nav aria-label="Bagian landing" className="hidden lg:block">
          <ul className="sticky top-8 space-y-0.5">
            {SECTIONS.map((sec) => (
              <li key={sec.id}>
                <a href={`#${sec.id}`} className="block rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-white hover:text-ink dark:text-stone-300 dark:hover:bg-stone-900">
                  {sec.label}
                </a>
              </li>
            ))}
            {hasCustomSections && (
              <li className="pt-4">
                <button type="button" onClick={resetMedia} className="px-3 text-xs font-medium text-stone-400 hover:text-rose-600">
                  Reset media ke bawaan
                </button>
              </li>
            )}
          </ul>
        </nav>

        <div className="space-y-6 pb-28">
          {/* HERO */}
          <Card id="hero" title="Hero" description="Bagian paling atas: 3 panel video/foto, judul, dan tombol.">
            <div className="grid grid-cols-3 gap-3">
              {["Kiri", "Tengah (tampil di HP)", "Kanan"].map((label, i) => (
                <MediaUploadField
                  key={i}
                  label={label}
                  accept="both"
                  folder="landing"
                  aspect="aspect-[9/14]"
                  hint={i === 1 ? "Video/foto vertikal." : " "}
                  value={s.hero.media[i]?.src ?? ""}
                  onChange={(src) => update((d) => { d.hero.media[i] = { src, poster: src ? d.hero.media[i]?.poster ?? "" : "" }; })}
                  onVideoMeta={(m) => update((d) => { d.hero.media[i] = { ...d.hero.media[i], poster: m.poster }; })}
                />
              ))}
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label="Judul besar" htmlFor="heroTitle"><input id="heroTitle" className={inputCls} {...text("heroTitle")} /></Field>
              <Field label="Subjudul (italic)" htmlFor="heroSubtitle"><input id="heroSubtitle" className={inputCls} {...text("heroSubtitle")} /></Field>
              <Field label="Tombol utama (ke Toko)" htmlFor="shopCardTitle"><input id="shopCardTitle" className={inputCls} {...text("shopCardTitle")} /></Field>
              <Field label="Tombol kedua (ke Komunitas)" htmlFor="eduCardTitle"><input id="eduCardTitle" className={inputCls} {...text("eduCardTitle")} /></Field>
            </div>
          </Card>

          {/* STRIP */}
          <Card id="strip" title="Strip keunggulan" description="Teks berjalan di bawah hero.">
            <ul className="flex flex-wrap gap-2">
              {s.marquee.map((item, i) => (
                <li key={`${item}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-lavender-soft py-1.5 pl-3.5 pr-1.5 text-sm font-medium text-plum dark:bg-stone-800 dark:text-lavender">
                  {item}
                  <button type="button" aria-label={`Hapus ${item}`} onClick={() => update((d) => { d.marquee.splice(i, 1); })} className="grid h-6 w-6 place-items-center rounded-full hover:bg-white/70 dark:hover:bg-stone-700">×</button>
                </li>
              ))}
            </ul>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newChip.trim()) return;
                update((d) => { d.marquee.push(newChip.trim()); });
                setNewChip("");
              }}
            >
              <input value={newChip} onChange={(e) => setNewChip(e.target.value)} placeholder="Tambah teks, mis. Aman untuk mutiara" className={inputCls} aria-label="Teks keunggulan baru" />
              <button type="submit" className={btn.secondary}>Tambah</button>
            </form>
          </Card>

          {/* LOOKBOOK */}
          <Card id="lookbook" title="Lookbook" description="Grid foto editorial + kotak “Kenapa Cleanova”.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Judul" htmlFor="lb-title"><input id="lb-title" className={inputCls} value={s.lookbook.title} onChange={(e) => update((d) => { d.lookbook.title = e.target.value; })} /></Field>
              <Field label="Aksen (italic)" htmlFor="lb-accent"><input id="lb-accent" className={inputCls} value={s.lookbook.accent} onChange={(e) => update((d) => { d.lookbook.accent = e.target.value; })} /></Field>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-[220px_minmax(0,1fr)]">
              <MediaUploadField label="Foto besar" accept="image" aspect="aspect-[4/5]" value={s.lookbook.model.image} onChange={(v) => update((d) => { d.lookbook.model.image = v; })} />
              <div className="space-y-5">
                <Field label="Caption foto besar" htmlFor="lb-cap"><input id="lb-cap" className={inputCls} value={s.lookbook.model.caption} onChange={(e) => update((d) => { d.lookbook.model.caption = e.target.value; })} /></Field>
                <Field label="Teks kecil di bawah caption" htmlFor="lb-sub"><input id="lb-sub" className={inputCls} value={s.lookbook.model.subcaption} onChange={(e) => update((d) => { d.lookbook.model.subcaption = e.target.value; })} /></Field>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <MediaUploadField label={`Foto ${i + 2}`} accept="image" aspect="aspect-square" hint=" " value={s.lookbook.tiles[i]?.image ?? ""} onChange={(v) => update((d) => { d.lookbook.tiles[i] = { alt: d.lookbook.tiles[i]?.alt ?? "", image: v }; })} />
                  <input aria-label={`Deskripsi foto ${i + 2}`} className={`${inputCls} text-xs`} placeholder="Deskripsi foto (aksesibilitas)" value={s.lookbook.tiles[i]?.alt ?? ""} onChange={(e) => update((d) => { d.lookbook.tiles[i] = { image: d.lookbook.tiles[i]?.image ?? "", alt: e.target.value }; })} />
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl bg-mist p-4 dark:bg-stone-950/50">
              <p className="mb-3 text-sm font-semibold">Kotak “Kenapa Cleanova”</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Judul kotak" htmlFor="valueTitle"><input id="valueTitle" className={inputCls} {...text("valueTitle")} /></Field>
                {(["valueCard1Title", "valueCard2Title", "valueCard3Title"] as const).map((k, i) => (
                  <Field key={k} label={`Poin ${i + 1}`} htmlFor={k}><input id={k} className={inputCls} {...text(k)} /></Field>
                ))}
              </div>
            </div>
          </Card>

          {/* STEPS */}
          <Card id="steps" title="Cara pakai" description="Tiga kartu video langkah pemakaian.">
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Judul" htmlFor="st-title"><input id="st-title" className={inputCls} value={s.steps.title} onChange={(e) => update((d) => { d.steps.title = e.target.value; })} /></Field>
              <Field label="Aksen (italic)" htmlFor="st-accent"><input id="st-accent" className={inputCls} value={s.steps.accent} onChange={(e) => update((d) => { d.steps.accent = e.target.value; })} /></Field>
              <Field label="Label kecil" htmlFor="st-badge"><input id="st-badge" className={inputCls} value={s.steps.badge} onChange={(e) => update((d) => { d.steps.badge = e.target.value; })} /></Field>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              {s.steps.items.map((step, i) => (
                <div key={i} className="space-y-3 rounded-xl border border-stone-200 p-3 dark:border-stone-800">
                  <MediaUploadField
                    label={`Langkah ${i + 1}`}
                    accept="video"
                    aspect="aspect-[4/5]"
                    hint=" "
                    value={step.video}
                    onChange={(v) => update((d) => { d.steps.items[i].video = v; })}
                    onVideoMeta={(m) => update((d) => { d.steps.items[i].poster = m.poster; })}
                  />
                  <input aria-label={`Judul langkah ${i + 1}`} className={inputCls} value={step.title} onChange={(e) => update((d) => { d.steps.items[i].title = e.target.value; })} />
                  <textarea aria-label={`Keterangan langkah ${i + 1}`} rows={2} className={`${inputCls} resize-none`} value={step.text} onChange={(e) => update((d) => { d.steps.items[i].text = e.target.value; })} />
                </div>
              ))}
            </div>
          </Card>

          {/* REELS */}
          <Card
            id="reels"
            title="Reels komunitas"
            description="Deretan video vertikal yang bisa digeser. Urutkan dengan tombol panah."
            actions={
              <button type="button" className={btn.secondary} onClick={() => update((d) => { d.reels.items.push({ video: "", poster: "", caption: "" }); })}>
                + Tambah reel
              </button>
            }
          >
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Label kecil" htmlFor="rl-eyebrow"><input id="rl-eyebrow" className={inputCls} value={s.reels.eyebrow} onChange={(e) => update((d) => { d.reels.eyebrow = e.target.value; })} /></Field>
              <Field label="Judul" htmlFor="rl-title"><input id="rl-title" className={inputCls} value={s.reels.title} onChange={(e) => update((d) => { d.reels.title = e.target.value; })} /></Field>
              <Field label="Aksen (italic)" htmlFor="rl-accent"><input id="rl-accent" className={inputCls} value={s.reels.accent} onChange={(e) => update((d) => { d.reels.accent = e.target.value; })} /></Field>
            </div>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {s.reels.items.map((reel, i) => (
                <li key={i} className="space-y-2 rounded-xl border border-stone-200 p-3 dark:border-stone-800">
                  <MediaUploadField
                    label={`Reel ${i + 1}`}
                    accept="video"
                    aspect="aspect-[9/16]"
                    hint=" "
                    value={reel.video}
                    onChange={(v) => update((d) => { d.reels.items[i].video = v; })}
                    onVideoMeta={(m) => update((d) => { d.reels.items[i].poster = m.poster; })}
                  />
                  <input aria-label={`Caption reel ${i + 1}`} placeholder="Caption" className={`${inputCls} text-xs`} value={reel.caption} onChange={(e) => update((d) => { d.reels.items[i].caption = e.target.value; })} />
                  <div className="flex items-center justify-between">
                    <div className="flex">
                      <button type="button" aria-label="Geser ke kiri" disabled={i === 0} onClick={() => update((d) => { d.reels.items = move(d.reels.items, i, i - 1); })} className={btn.icon}>←</button>
                      <button type="button" aria-label="Geser ke kanan" disabled={i === s.reels.items.length - 1} onClick={() => update((d) => { d.reels.items = move(d.reels.items, i, i + 1); })} className={btn.icon}>→</button>
                    </div>
                    <button type="button" onClick={() => update((d) => { d.reels.items.splice(i, 1); })} className="text-xs font-semibold text-rose-600 hover:underline">Hapus</button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {/* CIRCLE */}
          <Card id="circle" title="Cleanova Circle" description="Section ungu tua yang mengajak bergabung ke komunitas.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Label kecil" htmlFor="featureSubtitle"><input id="featureSubtitle" className={inputCls} {...text("featureSubtitle")} /></Field>
              <Field label="Judul" htmlFor="featureTitle"><input id="featureTitle" className={inputCls} {...text("featureTitle")} /></Field>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              {([1, 2, 3] as const).map((n) => (
                <div key={n} className="space-y-3 rounded-xl border border-stone-200 p-3 dark:border-stone-800">
                  <MediaUploadField
                    label={`Kartu ${n}`}
                    accept="image"
                    aspect="aspect-[4/5]"
                    hint=" "
                    value={texts[`feature${n}ImageUrl`] || DEFAULT_TEXTS[`feature${n}ImageUrl`]}
                    onChange={(v) => { setTexts((t) => ({ ...t, [`feature${n}ImageUrl`]: v })); setDirty(true); }}
                  />
                  <input aria-label={`Judul kartu ${n}`} className={inputCls} {...text(`feature${n}Title`)} />
                  <textarea aria-label={`Deskripsi kartu ${n}`} rows={3} className={`${inputCls} resize-none`} {...text(`feature${n}Description`)} />
                </div>
              ))}
            </div>
          </Card>

          {/* CARES */}
          <Card id="cares" title="Cleanova Cares" description="Cerita dampak (mis. program tanam mangrove).">
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Label kecil" htmlFor="cr-eyebrow"><input id="cr-eyebrow" className={inputCls} value={s.cares.eyebrow} onChange={(e) => update((d) => { d.cares.eyebrow = e.target.value; })} /></Field>
              <Field label="Judul" htmlFor="cr-title"><input id="cr-title" className={inputCls} value={s.cares.title} onChange={(e) => update((d) => { d.cares.title = e.target.value; })} /></Field>
              <Field label="Aksen (italic)" htmlFor="cr-accent"><input id="cr-accent" className={inputCls} value={s.cares.accent} onChange={(e) => update((d) => { d.cares.accent = e.target.value; })} /></Field>
            </div>
            <Field label="Keterangan" htmlFor="cr-text" className="mt-5"><input id="cr-text" className={inputCls} value={s.cares.text} onChange={(e) => update((d) => { d.cares.text = e.target.value; })} /></Field>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:max-w-md">
              {[0, 1].map((i) => (
                <MediaUploadField
                  key={i}
                  label={`Media ${i + 1}`}
                  accept="both"
                  aspect="aspect-[4/5]"
                  hint=" "
                  value={s.cares.media[i]?.src ?? ""}
                  onChange={(src) => update((d) => { d.cares.media[i] = { src, poster: d.cares.media[i]?.poster ?? "" }; })}
                  onVideoMeta={(m) => update((d) => { d.cares.media[i] = { ...d.cares.media[i], poster: m.poster }; })}
                />
              ))}
            </div>
          </Card>

          {/* STORE */}
          <Card id="store" title="Tersedia di" description="Dua panel: belanja online dan toko offline.">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-4">
                <p className="text-sm font-semibold">Online</p>
                <MediaUploadField label="Foto latar" accept="image" aspect="aspect-[4/3]" value={s.online.image} onChange={(v) => update((d) => { d.online.image = v; })} />
                <Field label="Label kecil" htmlFor="on-eyebrow"><input id="on-eyebrow" className={inputCls} value={s.online.eyebrow} onChange={(e) => update((d) => { d.online.eyebrow = e.target.value; })} /></Field>
                <Field label="Judul" htmlFor="on-title"><input id="on-title" className={inputCls} value={s.online.title} onChange={(e) => update((d) => { d.online.title = e.target.value; })} /></Field>
              </div>
              <div className="space-y-4">
                <p className="text-sm font-semibold">Offline</p>
                <MediaUploadField
                  label="Video/foto latar"
                  accept="both"
                  aspect="aspect-[4/3]"
                  value={s.offline.media.src}
                  onChange={(src) => update((d) => { d.offline.media = { src, poster: d.offline.media.poster ?? "" }; })}
                  onVideoMeta={(m) => update((d) => { d.offline.media.poster = m.poster; })}
                />
                <Field label="Label kecil" htmlFor="off-eyebrow"><input id="off-eyebrow" className={inputCls} value={s.offline.eyebrow} onChange={(e) => update((d) => { d.offline.eyebrow = e.target.value; })} /></Field>
                <Field label="Judul" htmlFor="off-title"><input id="off-title" className={inputCls} value={s.offline.title} onChange={(e) => update((d) => { d.offline.title = e.target.value; })} /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Nama toko" htmlFor="off-store"><input id="off-store" className={inputCls} value={s.offline.storeName} onChange={(e) => update((d) => { d.offline.storeName = e.target.value; })} /></Field>
                  <Field label="Area" htmlFor="off-area"><input id="off-area" className={inputCls} value={s.offline.storeArea} onChange={(e) => update((d) => { d.offline.storeArea = e.target.value; })} /></Field>
                </div>
              </div>
            </div>
          </Card>

          {/* CTA */}
          <Card id="cta" title="Penutup" description="Ajakan terakhir sebelum footer.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Judul" htmlFor="ctaTitle"><input id="ctaTitle" className={inputCls} {...text("ctaTitle")} /></Field>
              <Field label="Subjudul (italic)" htmlFor="ctaSubtitle"><input id="ctaSubtitle" className={inputCls} {...text("ctaSubtitle")} /></Field>
            </div>
          </Card>

          {/* LINKS */}
          <Card id="links" title="Link & kontak" description="Dipakai di tombol, panel toko, dan footer.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="WhatsApp admin" htmlFor="whatsappUrl" hint="Tombol “Tanya admin”, kontak, & bantuan pesanan. Format: https://wa.me/62812xxxxxxx"><input id="whatsappUrl" className={inputCls} {...text("whatsappUrl")} /></Field>
              <Field label="WhatsApp kolaborasi" htmlFor="ln-collab"><input id="ln-collab" className={inputCls} value={s.links.waCollab} onChange={(e) => update((d) => { d.links.waCollab = e.target.value; })} /></Field>
              <Field label="Instagram" htmlFor="ln-ig"><input id="ln-ig" className={inputCls} value={s.links.instagram} onChange={(e) => update((d) => { d.links.instagram = e.target.value; })} /></Field>
              <Field label="TikTok" htmlFor="ln-tt"><input id="ln-tt" className={inputCls} value={s.links.tiktok} onChange={(e) => update((d) => { d.links.tiktok = e.target.value; })} /></Field>
              <Field label="TikTok Shop" htmlFor="ln-tts"><input id="ln-tts" className={inputCls} value={s.links.tiktokShop} onChange={(e) => update((d) => { d.links.tiktokShop = e.target.value; })} /></Field>
              <Field label="Shopee" htmlFor="ln-sp"><input id="ln-sp" className={inputCls} value={s.links.shopee} onChange={(e) => update((d) => { d.links.shopee = e.target.value; })} /></Field>
            </div>
          </Card>
        </div>
      </div>

      {/* Bar simpan */}
      <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur transition-transform dark:border-stone-800 dark:bg-stone-900/95 lg:left-64 ${dirty ? "translate-y-0" : "translate-y-full"}`}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <p className="text-sm text-stone-600 dark:text-stone-300">Ada perubahan yang belum disimpan.</p>
          <div className="flex gap-2">
            <button type="button" className={btn.ghost} onClick={() => { setTexts(initialTexts); setS(initialSections); setDirty(false); }} disabled={isPending}>Buang</button>
            <button type="button" className={btn.primary} onClick={save} disabled={isPending}>{isPending ? "Menyimpan…" : "Simpan perubahan"}</button>
          </div>
        </div>
      </div>
    </>
  );
}
