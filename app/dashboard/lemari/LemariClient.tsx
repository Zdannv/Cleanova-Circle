"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import PhotoUpload from "../../../components/PhotoUpload";
import { Swatch, SWATCH } from "../components/Swatch";
import { isDueState } from "../components/JewelryBox";
import Wardrobe, { type Filter } from "./Wardrobe";
import { LEMARI_CAPACITY, SHELVES, SHELF_ICON, SHELF_MAP, autoName, nameForShelf, shelfOf, shelfPhoto, type ShelfKey } from "../../../lib/lemari";
import {
  CARE_MAP,
  CARE_PROFILES,
  INTERVAL_OPTIONS,
  careStatus,
  formatDateID,
  isJewelryType,
  statusText,
  suggestedInterval,
  type CareStatus,
  type JewelryType,
} from "../../../lib/care";
import { formatRupiah } from "../../../lib/shop";
import {
  addJewelryAction,
  deleteJewelryAction,
  markCleanedAction,
  setReminderAction,
  undoCleanedAction,
  updateJewelryAction,
  type ItemDTO,
} from "./actions";
import type { Badge } from "../../../lib/badges";
import { BadgeMedal } from "../components/BadgeMedal";

type Refill = { name: string; slug: string; imageUrl: string; price: number } | null;

const DAY = 86400000;
const asType = (t: string): JewelryType => (isJewelryType(t) ? t : "perak");

export default function LemariClient({
  initialItems,
  email,
  refill,
  now: initialNow,
  ownerName,
  openNew = false,
  badges = [],
}: {
  initialItems: ItemDTO[];
  email: string | null;
  refill: Refill;
  now: number;
  ownerName: string;
  openNew?: boolean;
  badges?: Badge[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [now, setNow] = useState(initialNow);
  const [editing, setEditing] = useState<ItemDTO | "new" | null>(openNew ? "new" : null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("semua");
  const [newShelf, setNewShelf] = useState<ShelfKey | null>(null);

  const withStatus = items.map((it) => ({ it, s: careStatus(it, now) })).sort((a, b) => a.s.dueAt - b.s.dueAt);
  const due = withStatus.filter(({ s }) => isDueState(s.state));
  const cared = withStatus.filter(({ s }) => !isDueState(s.state));
  const selected = withStatus.find(({ it }) => it.id === selectedId) ?? null;

  const replace = (dto: ItemDTO) => setItems((prev) => prev.map((x) => (x.id === dto.id ? dto : x)));

  const markCleaned = async (item: ItemDTO) => {
    setBusyId(item.id);
    const res = await markCleanedAction(item.id);
    setBusyId(null);
    if (!res.ok) return toast.error(res.error);
    const cleanedAt = new Date(res.data.lastCleanedAt ?? 0).getTime();
    setNow((n) => Math.max(n, cleanedAt));
    replace(res.data);
    res.data.newBadges.forEach((t) => toast(`🏅 Lencana baru: ${t}`, { description: "Lihat koleksi lencanamu di Profil.", duration: 7000 }));
    if (res.data.newBadges.length) router.refresh();
    toast.success(`${item.name} kinclong lagi ✨`, {
      duration: 8000,
      description: `Jadwal berikutnya ${formatDateID(cleanedAt + res.data.intervalDays * DAY, { day: "numeric", month: "long" })}.`,
      action: {
        label: "Batalkan",
        onClick: async () => {
          const undo = await undoCleanedAction(item.id);
          if (undo.ok) replace(undo.data);
          else toast.error(undo.error);
        },
      },
    });
  };

  const toggleReminder = async (item: ItemDTO) => {
    const on = !item.remindersOn;
    replace({ ...item, remindersOn: on });
    const res = await setReminderAction(item.id, on);
    if (!res.ok) {
      replace(item);
      toast.error(res.error);
    } else toast(on ? "Pengingat email dinyalakan" : "Pengingat email dimatikan", { description: item.name });
  };

  const openAdd = (shelf: ShelfKey | null) => {
    if (items.length >= LEMARI_CAPACITY) {
      toast.error(`Lemari sudah penuh (${LEMARI_CAPACITY} koleksi). Hapus yang tidak dipakai dulu.`);
      return;
    }
    setNewShelf(shelf);
    setEditing("new");
  };

  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: "semua", label: "Semua", n: items.length },
    { key: "perlu", label: "Perlu dirawat", n: due.length },
    { key: "terawat", label: "Terawat", n: cared.length },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow text-amber-700">Lemari Perhiasan</p>
          <h1 className="display mt-3 text-4xl sm:text-5xl text-ink">
            Koleksi <span className="font-serif italic font-normal tracking-tight text-plum">kesayanganmu.</span>
          </h1>
          <p className="mt-3 leading-relaxed text-stone-500">Taruh tiap perhiasan di raknya: kalung digantung, cincin di bantalan, jam di laci. Muat sampai {LEMARI_CAPACITY} koleksi, kami jaga jadwal rawatnya.</p>
        </div>
        <button type="button" onClick={() => openAdd(null)} className="inline-flex items-center gap-2 self-start rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-plum sm:self-auto">
          <span aria-hidden="true" className="text-lg leading-none">+</span> Tambah koleksi
        </button>
      </header>

      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-white p-1 shadow-sm" role="tablist" aria-label="Saring koleksi">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={filter === t.key}
                onClick={() => setFilter(t.key)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-semibold transition-colors sm:px-4 sm:text-sm ${filter === t.key ? "bg-ink text-white" : "text-stone-500 hover:text-ink"}`}
              >
                {t.label}
                <span className={`rounded-full px-1.5 text-[11px] ${filter === t.key ? "bg-white/20" : t.key === "perlu" && t.n > 0 ? "bg-rose-500 text-white" : "bg-stone-100"}`}>{t.n}</span>
              </button>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-xs text-stone-500">
            <svg className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" /></svg>
            {email ? <span>Pengingat ke <strong className="font-semibold text-ink">{email}</strong></span> : <span>Tambahkan email agar pengingat bisa dikirim.</span>}
          </p>
        </div>
      )}

      {items.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-3xl bg-lavender-soft/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-stone-600">
            <b className="font-semibold text-ink">Lemarimu masih kosong.</b> Pilih rak di bawah untuk menaruh perhiasan pertama, atau mulai dari Cek Kilau untuk tahu jadwal rawat yang pas.
          </p>
          <Link href="/dashboard/cek-kilau" className="whitespace-nowrap rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-plum">
            Mulai Cek Kilau
          </Link>
        </div>
      )}

      <Wardrobe ownerName={ownerName} entries={withStatus} filter={filter} onSelect={setSelectedId} onAdd={openAdd} />

      {items.length > 0 && <p className="text-center text-xs text-stone-500">Ketuk perhiasan untuk melihat tips, riwayat, dan menandai sudah dibersihkan. Geser rak ke samping kalau isinya banyak.</p>}

      {badges.length > 0 && (() => {
        const earned = badges.filter((b) => b.earned);
        // Lencana berikutnya = yang paling sedikit sisa langkahnya.
        const next = badges.filter((b) => !b.earned).sort((a, b) => a.target - a.current - (b.target - b.current) || b.current / b.target - a.current / a.target)[0];
        return (
          <Link href="/dashboard/profile#lencana" className="group flex flex-wrap items-center gap-4 rounded-3xl border border-stone-200/80 bg-white p-4 transition-shadow hover:shadow-lg hover:shadow-plum/5 sm:p-5">
            <span className="flex -space-x-2">
              {(earned.length ? earned.slice(-4) : next ? [next] : []).map((b) => (
                <span key={b.key} className="rounded-full ring-2 ring-white"><BadgeMedal badge={b} size={44} /></span>
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{earned.length ? `${earned.length} lencana didapat` : "Kumpulkan lencana perawatan"}</span>
              {next && (
                <span className="mt-0.5 block text-sm text-stone-500">
                  Berikutnya: <b className="font-semibold text-ink">{next.title}</b> · {next.current}/{next.target}
                </span>
              )}
            </span>
            <span className="text-sm font-semibold text-plum transition-transform group-hover:translate-x-0.5">Lihat semua →</span>
          </Link>
        );
      })()}

      {refill && items.length > 0 && (
        <Link href={`/shop/tambah/${refill.slug}`} className="group flex items-center gap-4 rounded-3xl border border-stone-200/80 bg-white p-4 transition-shadow hover:shadow-lg hover:shadow-plum/5 sm:p-5">
          <span className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl bg-lavender-soft">
            <Image src={refill.imageUrl} alt="" fill unoptimized={refill.imageUrl.startsWith("http")} sizes="64px" className="object-cover" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Cairan pembersihmu mulai menipis?</span>
            <span className="mt-0.5 block truncate text-sm text-stone-500">{refill.name} · {formatRupiah(refill.price)}</span>
          </span>
          <span className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-plum">+ Keranjang</span>
        </Link>
      )}

      {selected && !editing && (
        <DetailSheet
          item={selected.it}
          status={selected.s}
          busy={busyId === selected.it.id}
          onClose={() => setSelectedId(null)}
          onClean={() => markCleaned(selected.it)}
          onEdit={() => setEditing(selected.it)}
          onToggleReminder={() => toggleReminder(selected.it)}
        />
      )}

      {editing && (
        <ItemDialog
          item={editing === "new" ? null : editing}
          shelf={editing === "new" ? newShelf : null}
          onClose={() => {
            setEditing(null);
            if (openNew) window.history.replaceState(null, "", "/dashboard/lemari");
          }}
          onSaved={(dto, isNew) => {
            if (openNew) window.history.replaceState(null, "", "/dashboard/lemari");
            setNow((n) => Math.max(n, dto.lastCleanedAt ? new Date(dto.lastCleanedAt).getTime() : n));
            setItems((prev) => (isNew ? [...prev, dto] : prev.map((x) => (x.id === dto.id ? dto : x))));
            setEditing(null);
          }}
          onDeleted={(id) => {
            setItems((prev) => prev.filter((x) => x.id !== id));
            setEditing(null);
            setSelectedId(null);
          }}
        />
      )}
    </div>
  );
}

/* --------------------------- Panel detail --------------------------- */

function DetailSheet({
  item,
  status,
  busy,
  onClose,
  onClean,
  onEdit,
  onToggleReminder,
}: {
  item: ItemDTO;
  status: CareStatus;
  busy: boolean;
  onClose: () => void;
  onClean: () => void;
  onEdit: () => void;
  onToggleReminder: () => void;
}) {
  const type = asType(item.type);
  const profile = CARE_MAP[type];
  const due = isDueState(status.state);
  const shine = status.state === "baru" ? null : Math.round(Math.max(0, 1 - status.progress) * 100);
  const nextDue = item.lastCleanedAt ? new Date(item.lastCleanedAt).getTime() + item.intervalDays * DAY : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const barColor =
    status.state === "terlambat" ? "bg-rose-500" : status.state === "hari-ini" ? "bg-amber-500" : status.state === "segera" ? "bg-amber-400" : "bg-plum";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <button type="button" aria-label="Tutup" onClick={onClose} className="absolute inset-0 bg-ink/50 backdrop-blur-sm" />
      <div className="relative flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl animate-rise [animation-duration:350ms] sm:max-h-none sm:max-w-md sm:rounded-none sm:rounded-l-[1.75rem]">
        <div className="relative h-60 flex-shrink-0 sm:h-72" style={{ background: SWATCH[type] }}>
          <Image src={item.photoUrl || shelfPhoto(shelfOf(item), type)} alt={item.name} fill unoptimized={!!item.photoUrl} sizes="448px" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
          <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink backdrop-blur hover:bg-white">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
          </button>
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{SHELF_MAP[shelfOf(item)].title} · {profile.short}</p>
            <h2 id="detail-title" className="mt-1 text-2xl font-semibold tracking-tight">{item.name}</h2>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Sisa kilau */}
          <section>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-stone-500">Sisa kilau</p>
                <p className="text-3xl font-semibold tracking-tight">{shine === null ? "—" : `${shine}%`}</p>
              </div>
              <p className={`text-right text-sm font-semibold ${status.state === "terlambat" ? "text-rose-600" : due ? "text-amber-700" : "text-plum"}`}>{statusText(status)}</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
              <div className={`h-full rounded-full transition-[width] duration-700 ${barColor}`} style={{ width: `${shine ?? 0}%` }} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-stone-500">Terakhir dibersihkan</dt>
                <dd className="mt-0.5 font-semibold">{item.lastCleanedAt ? formatDateID(item.lastCleanedAt, { day: "numeric", month: "long" }) : "Belum dicatat"}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Jadwal berikutnya</dt>
                <dd className="mt-0.5 font-semibold">{nextDue ? formatDateID(nextDue, { day: "numeric", month: "long" }) : `Setiap ${item.intervalDays} hari`}</dd>
              </div>
            </dl>
          </section>

          <div className="space-y-2">
            <button
              type="button"
              onClick={onClean}
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 text-sm font-semibold text-white transition-colors hover:bg-plum disabled:opacity-60"
            >
              {busy ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
              )}
              Sudah dibersihkan
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={onEdit} className="rounded-full border border-stone-200 py-2.5 text-sm font-semibold hover:border-ink">
                Ubah
              </button>
              <button
                type="button"
                onClick={onToggleReminder}
                aria-pressed={item.remindersOn}
                className={`rounded-full border py-2.5 text-sm font-semibold transition-colors ${item.remindersOn ? "border-plum/30 bg-lavender-soft text-plum" : "border-stone-200 text-stone-500"}`}
              >
                {item.remindersOn ? "Pengingat aktif" : "Pengingat mati"}
              </button>
            </div>
          </div>

          {/* Tips sesuai jenis */}
          <section className="rounded-2xl bg-lavender-soft/60 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Swatch type={type} size={22} /> Cara rawat {profile.short.toLowerCase()}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-stone-600">
              <li className="flex gap-2">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-plum" />
                {type === "mutiara" ? "Jangan direndam. Oles dengan sikat yang dibasahi Natural Jewelry Wash, lalu lap sampai kering." : `Rendam dengan Natural Jewelry Wash ${profile.soak}, sikat lembut, lalu bilas.`}
              </li>
              {profile.avoid.slice(0, 2).map((a) => (
                <li key={a} className="flex gap-2">
                  <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-rose-400" />
                  Hindari: {a.charAt(0).toLowerCase() + a.slice(1)}
                </li>
              ))}
            </ul>
            <Link href="/dashboard/cek-kilau" className="mt-3 inline-block text-xs font-semibold text-plum">Cek kondisinya lebih detail di Cek Kilau →</Link>
          </section>

          {/* Riwayat */}
          <section>
            <h3 className="flex items-center justify-between text-sm font-semibold">
              Riwayat perawatan
              <span className="text-xs font-medium text-stone-500">{item.cleanCount}× dirawat</span>
            </h3>
            {item.history.length === 0 ? (
              <p className="mt-2 text-sm text-stone-500">Belum ada catatan. Tandai setelah membersihkannya.</p>
            ) : (
              <ol className="mt-3 space-y-0">
                {item.history.map((h, i) => (
                  <li key={h} className="relative flex items-center gap-3 pb-3 pl-5 last:pb-0">
                    {i < item.history.length - 1 && <span aria-hidden="true" className="absolute left-[5px] top-3 h-full w-px bg-stone-200" />}
                    <span aria-hidden="true" className={`absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 ${i === 0 ? "border-plum bg-plum" : "border-stone-300 bg-white"}`} />
                    <span className="text-sm">{formatDateID(h, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {item.notes && <p className="rounded-2xl border border-stone-200/80 p-4 text-sm italic text-stone-600">“{item.notes}”</p>}
        </div>
      </div>
    </div>
  );
}

const todayISO = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

function ItemDialog({
  item,
  shelf: initialShelf = null,
  onClose,
  onSaved,
  onDeleted,
}: {
  item: ItemDTO | null;
  shelf?: ShelfKey | null;
  onClose: () => void;
  onSaved: (dto: ItemDTO, isNew: boolean) => void;
  onDeleted: (id: string) => void;
}) {
  const [name, setName] = useState(item?.name ?? (initialShelf ? autoName(initialShelf, null, null) : ""));
  // Nama bawaan lama ("Perak saya") dianggap otomatis, jadi ikut berubah saat bentuk dipilih.
  const [nameTouched, setNameTouched] = useState(!!item && !CARE_PROFILES.some((p) => item.name === `${p.short} saya`));
  const [type, setType] = useState<JewelryType | null>(item && isJewelryType(item.type) ? item.type : initialShelf === "jam" ? "jam" : null);
  const [shape, setShape] = useState<ShelfKey | null>(item ? shelfOf(item) : initialShelf);
  const [intervalDays, setIntervalDays] = useState(item?.intervalDays ?? 14);
  const [intervalTouched, setIntervalTouched] = useState(!!item);
  const [photoUrl, setPhotoUrl] = useState(item?.photoUrl ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [remindersOn, setRemindersOn] = useState(item?.remindersOn ?? true);
  const [lastMode, setLastMode] = useState<"today" | "never" | "date">("never");
  const [lastDate, setLastDate] = useState(todayISO());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const suggested = type ? suggestedInterval(type) : null;

  const chooseType = (t: JewelryType) => {
    setType(t);
    if (!intervalTouched) setIntervalDays(suggestedInterval(t));
    // Jam & gelang charm punya rak tetap.
    const nextShape = t === "jam" ? "jam" : t === "charm" ? "gelang" : shape === "jam" ? null : shape;
    setShape(nextShape);
    if (!nameTouched) setName(autoName(nextShape, t, CARE_MAP[t].short));
  };

  const chooseShape = (sh: ShelfKey) => {
    setShape(sh);
    let nextType = type;
    if (sh === "jam") nextType = "jam";
    else if (type === "jam" || (type === "charm" && sh !== "gelang")) nextType = null;
    if (nextType !== type) {
      setType(nextType);
      if (nextType && !intervalTouched) setIntervalDays(suggestedInterval(nextType));
    }
    if (!nameTouched) setName(autoName(sh, nextType, nextType ? CARE_MAP[nextType].short : null));
  };

  // Nama akhir memuat kata bentuknya supaya barang masuk ke rak yang dipilih.
  const finalName = shape ? nameForShelf(name, shape, type ?? "") : name.trim();
  const destination = SHELF_MAP[shelfOf({ name: finalName, type: type ?? "" })];
  // Nama otomatis tanpa bentuk ("Emas saya") selalu jatuh ke rak serbaguna, jadi bentuk wajib dipilih dulu.
  const needsShape = !shape && !nameTouched;

  const save = () =>
    startTransition(async () => {
      if (!type) {
        toast.error("Pilih jenis perhiasan.");
        return;
      }
      const input = { name: finalName, type, intervalDays, photoUrl, notes, remindersOn, lastCleaned: lastMode === "date" ? lastDate : lastMode };
      const res = item ? await updateJewelryAction(item.id, input) : await addJewelryAction(input);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(item ? "Perubahan disimpan" : "Koleksi ditambahkan ke lemari");
      const fresh = (res.data as { newBadges?: string[] }).newBadges ?? [];
      fresh.forEach((t) => toast(`🏅 Lencana baru: ${t}`, { description: "Lihat koleksi lencanamu di Profil." }));
      onSaved(res.data, !item);
    });

  const remove = () =>
    startTransition(async () => {
      if (!item) return;
      const res = await deleteJewelryAction(item.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast(`${item.name} dihapus dari lemari`);
      onDeleted(item.id);
    });

  const inputCls =
    "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="item-dialog-title">
      <button type="button" aria-label="Tutup" onClick={onClose} className="absolute inset-0 bg-ink/50 backdrop-blur-sm" />
      <div className="relative flex max-h-[92svh] w-full max-w-xl flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl sm:rounded-[1.75rem]">
        <div className="flex items-center justify-between border-b border-stone-200/80 px-6 py-4">
          <h2 id="item-dialog-title" className="text-lg font-semibold">{item ? "Ubah koleksi" : "Tambah koleksi"}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-9 w-9 place-items-center rounded-full hover:bg-stone-100">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-600">Bentuk <span className="font-normal text-stone-400">· menentukan raknya di lemari</span></legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {SHELVES.map((sh) => (
                <button
                  key={sh.key}
                  type="button"
                  aria-pressed={shape === sh.key}
                  onClick={() => chooseShape(sh.key)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-semibold transition-colors ${
                    shape === sh.key ? "border-plum bg-lavender-soft/70 text-plum" : "border-stone-200 text-stone-600 hover:border-stone-300"
                  }`}
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d={SHELF_ICON[sh.key]} />
                  </svg>
                  {sh.key === "lainnya" ? "Lainnya" : sh.noun}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-600">Bahan <span className="font-normal text-stone-400">· menentukan cara & jadwal rawat</span></legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CARE_PROFILES.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={type === p.key}
                  onClick={() => chooseType(p.key)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    type === p.key ? "border-plum bg-lavender-soft/70" : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <Swatch type={p.key} size={22} />
                  {p.short}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
            <PhotoUpload value={photoUrl} onChange={setPhotoUrl} folder="lemari" label="Foto (opsional)" aspect="aspect-square" placeholder="Tambah foto" className="w-36 sm:w-auto" />
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-stone-600">Nama</span>
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setNameTouched(true);
                  }}
                  maxLength={60}
                  placeholder="mis. Cincin perak dari Ibu"
                  className={inputCls}
                />
                {needsShape ? (
                  <span className="mt-1.5 block text-xs text-stone-500">Pilih bentuknya di atas supaya masuk ke rak yang pas.</span>
                ) : finalName && (
                  <span className="mt-1.5 block text-xs text-stone-500">
                    {finalName !== name.trim() ? <>Tersimpan sebagai “<b className="font-semibold text-ink">{finalName}</b>” · </> : null}
                    Masuk ke <b className="font-semibold text-plum">{destination.title.toLowerCase()}</b>
                  </span>
                )}
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-stone-600">Catatan (opsional)</span>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} rows={2} placeholder="mis. Dipakai setiap hari kerja" className={`${inputCls} resize-none`} />
              </label>
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-600">Bersihkan setiap</legend>
            <div className="flex flex-wrap gap-2">
              {INTERVAL_OPTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={intervalDays === d}
                  onClick={() => {
                    setIntervalDays(d);
                    setIntervalTouched(true);
                  }}
                  className={`relative rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                    intervalDays === d ? "border-ink bg-ink text-white" : "border-stone-200 hover:border-stone-400"
                  }`}
                >
                  {d} hari
                  {suggested === d && <span className="absolute -right-1 -top-2 rounded-full bg-plum px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-white">Saran</span>}
                </button>
              ))}
            </div>
          </fieldset>

          {!item && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-stone-600">Terakhir dibersihkan</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["never", "Belum pernah / lupa"],
                    ["today", "Hari ini"],
                    ["date", "Pilih tanggal"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={lastMode === k}
                    onClick={() => setLastMode(k)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      lastMode === k ? "border-ink bg-ink text-white" : "border-stone-200 hover:border-stone-400"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {lastMode === "date" && (
                <input type="date" value={lastDate} max={todayISO()} onChange={(e) => setLastDate(e.target.value)} aria-label="Tanggal terakhir dibersihkan" className={`${inputCls} mt-3 max-w-[220px]`} />
              )}
            </fieldset>
          )}

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-mist px-4 py-3">
            <span>
              <span className="block text-sm font-semibold">Pengingat email</span>
              <span className="block text-xs text-stone-500">Kami kirim email saat jadwalnya tiba.</span>
            </span>
            <input type="checkbox" checked={remindersOn} onChange={(e) => setRemindersOn(e.target.checked)} className="peer sr-only" />
            <span aria-hidden="true" className="relative h-6 w-11 flex-shrink-0 rounded-full bg-stone-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-plum peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-amber-200" />
          </label>
        </div>

        <div className="flex items-center gap-2 border-t border-stone-200/80 px-6 py-4">
          {item &&
            (confirmDelete ? (
              <span className="flex items-center gap-2 text-sm">
                <span className="text-stone-500">Hapus?</span>
                <button type="button" onClick={remove} disabled={pending} className="rounded-full bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700">Ya, hapus</button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full px-3 py-2 text-xs font-semibold text-stone-500 hover:bg-stone-100">Batal</button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-full px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>
            ))}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100">Batal</button>
            <button type="button" onClick={save} disabled={pending || !type || !finalName || needsShape} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-plum disabled:opacity-40">
              {pending ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
