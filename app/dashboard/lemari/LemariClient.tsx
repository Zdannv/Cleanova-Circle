"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import PhotoUpload from "../../../components/PhotoUpload";
import { Swatch, SWATCH, typePhoto } from "../components/Swatch";
import { BoxShell, Compartment, EmptySlot, isDueState } from "../components/JewelryBox";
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
type Filter = "semua" | "perlu" | "terawat";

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

  const withStatus = items.map((it) => ({ it, s: careStatus(it, now) })).sort((a, b) => a.s.dueAt - b.s.dueAt);
  const due = withStatus.filter(({ s }) => isDueState(s.state));
  const cared = withStatus.filter(({ s }) => !isDueState(s.state));
  const shown = filter === "perlu" ? due : filter === "terawat" ? cared : withStatus;
  const emptySlots = filter !== "semua" ? 0 : items.length === 0 ? 4 : Math.max(1, (4 - (items.length % 4)) % 4);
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

  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: "semua", label: "Semua", n: items.length },
    { key: "perlu", label: "Perlu dirawat", n: due.length },
    { key: "terawat", label: "Terawat", n: cared.length },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow text-amber-700 dark:text-amber-300">Lemari Perhiasan</p>
          <h1 className="display mt-3 text-4xl sm:text-5xl text-ink dark:text-white">
            Koleksi <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">kesayanganmu.</span>
          </h1>
          <p className="mt-3 leading-relaxed text-stone-500 dark:text-stone-400">Simpan perhiasan, jam, dan aksesorimu di sini. Kami jaga jadwal rawatnya.</p>
        </div>
        <button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-2 self-start rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink sm:self-auto">
          <span aria-hidden="true" className="text-lg leading-none">+</span> Tambah koleksi
        </button>
      </header>

      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-white p-1 shadow-sm dark:bg-stone-900" role="tablist" aria-label="Saring koleksi">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={filter === t.key}
                onClick={() => setFilter(t.key)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-semibold transition-colors sm:px-4 sm:text-sm ${filter === t.key ? "bg-ink text-white dark:bg-white dark:text-ink" : "text-stone-500 hover:text-ink dark:hover:text-white"}`}
              >
                {t.label}
                <span className={`rounded-full px-1.5 text-[11px] ${filter === t.key ? "bg-white/20" : t.key === "perlu" && t.n > 0 ? "bg-rose-500 text-white" : "bg-stone-100 dark:bg-stone-800"}`}>{t.n}</span>
              </button>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
            <svg className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" /></svg>
            {email ? <span>Pengingat ke <strong className="font-semibold text-ink dark:text-white">{email}</strong></span> : <span>Tambahkan email agar pengingat bisa dikirim.</span>}
          </p>
        </div>
      )}

      <BoxShell
        title={`Lemari ${ownerName}`}
        subtitle={items.length ? `${items.length} koleksi · ${due.length ? `${due.length} perlu dirawat` : "semua terawat"}` : "Masih kosong"}
      >
        {items.length === 0 && (
          <div className="mb-4 text-center sm:mb-5">
            <p className="text-sm text-white/80">Isi sekat pertamamu, atau mulai dari Cek Kilau untuk tahu jadwal yang pas.</p>
            <Link href="/dashboard/cek-kilau" className="mt-3 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-plum-deep hover:bg-lavender">
              Mulai Cek Kilau
            </Link>
          </div>
        )}
        {shown.length === 0 && items.length > 0 ? (
          <p className="py-14 text-center text-sm text-white/75">{filter === "perlu" ? "Tidak ada yang perlu dirawat. Semua kinclong ✨" : "Belum ada koleksi yang terawat. Tandai setelah dibersihkan."}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {shown.map(({ it, s }) => (
              <li key={it.id}>
                <button type="button" onClick={() => setSelectedId(it.id)} aria-label={`${it.name}: ${statusText(s)}`} className="group block w-full rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/70">
                  <Compartment name={it.name} type={asType(it.type)} photoUrl={it.photoUrl} status={s} statusLabel={statusText(s)} reminder={it.remindersOn} />
                </button>
              </li>
            ))}
            {Array.from({ length: emptySlots }, (_, i) => (
              <li key={`slot-${i}`}>
                <button type="button" onClick={() => setEditing("new")} aria-label="Tambah koleksi" className="group block w-full rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/70">
                  <EmptySlot label={i === 0 ? "Tambah koleksi" : "Slot kosong"} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </BoxShell>

      {items.length > 0 && <p className="text-center text-xs text-stone-500 dark:text-stone-400">Ketuk sekat untuk melihat tips, riwayat, dan menandai sudah dibersihkan.</p>}

      {badges.length > 0 && (() => {
        const earned = badges.filter((b) => b.earned);
        // Lencana berikutnya = yang paling sedikit sisa langkahnya.
        const next = badges.filter((b) => !b.earned).sort((a, b) => a.target - a.current - (b.target - b.current) || b.current / b.target - a.current / a.target)[0];
        return (
          <Link href="/dashboard/profile#lencana" className="group flex flex-wrap items-center gap-4 rounded-3xl border border-stone-200/80 bg-white p-4 transition-shadow hover:shadow-lg hover:shadow-plum/5 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
            <span className="flex -space-x-2">
              {(earned.length ? earned.slice(-4) : next ? [next] : []).map((b) => (
                <span key={b.key} className="rounded-full ring-2 ring-white dark:ring-stone-900"><BadgeMedal badge={b} size={44} /></span>
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{earned.length ? `${earned.length} lencana didapat` : "Kumpulkan lencana perawatan"}</span>
              {next && (
                <span className="mt-0.5 block text-sm text-stone-500 dark:text-stone-400">
                  Berikutnya: <b className="font-semibold text-ink dark:text-white">{next.title}</b> · {next.current}/{next.target}
                </span>
              )}
            </span>
            <span className="text-sm font-semibold text-plum transition-transform group-hover:translate-x-0.5 dark:text-lavender">Lihat semua →</span>
          </Link>
        );
      })()}

      {refill && items.length > 0 && (
        <Link href={`/shop/tambah/${refill.slug}`} className="group flex items-center gap-4 rounded-3xl border border-stone-200/80 bg-white p-4 transition-shadow hover:shadow-lg hover:shadow-plum/5 dark:border-stone-800 dark:bg-stone-900 sm:p-5">
          <span className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl bg-lavender-soft">
            <Image src={refill.imageUrl} alt="" fill unoptimized={refill.imageUrl.startsWith("http")} sizes="64px" className="object-cover" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Cairan pembersihmu mulai menipis?</span>
            <span className="mt-0.5 block truncate text-sm text-stone-500 dark:text-stone-400">{refill.name} · {formatRupiah(refill.price)}</span>
          </span>
          <span className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-plum dark:bg-white dark:text-ink">+ Keranjang</span>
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
    status.state === "terlambat" ? "bg-rose-500" : status.state === "hari-ini" ? "bg-amber-500" : status.state === "segera" ? "bg-amber-400" : "bg-plum dark:bg-lavender";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <button type="button" aria-label="Tutup" onClick={onClose} className="absolute inset-0 bg-ink/50 backdrop-blur-sm" />
      <div className="relative flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl animate-rise [animation-duration:350ms] dark:bg-stone-900 sm:max-h-none sm:max-w-md sm:rounded-none sm:rounded-l-[1.75rem]">
        <div className="relative h-60 flex-shrink-0 sm:h-72" style={{ background: SWATCH[type] }}>
          <Image src={item.photoUrl || typePhoto(type)} alt={item.name} fill unoptimized={!!item.photoUrl} sizes="448px" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
          <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink backdrop-blur hover:bg-white">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
          </button>
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{profile.label}</p>
            <h2 id="detail-title" className="mt-1 text-2xl font-semibold tracking-tight">{item.name}</h2>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Sisa kilau */}
          <section>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Sisa kilau</p>
                <p className="text-3xl font-semibold tracking-tight">{shine === null ? "—" : `${shine}%`}</p>
              </div>
              <p className={`text-right text-sm font-semibold ${status.state === "terlambat" ? "text-rose-600" : due ? "text-amber-700 dark:text-amber-300" : "text-plum dark:text-lavender"}`}>{statusText(status)}</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800" aria-hidden="true">
              <div className={`h-full rounded-full transition-[width] duration-700 ${barColor}`} style={{ width: `${shine ?? 0}%` }} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-stone-500 dark:text-stone-400">Terakhir dibersihkan</dt>
                <dd className="mt-0.5 font-semibold">{item.lastCleanedAt ? formatDateID(item.lastCleanedAt, { day: "numeric", month: "long" }) : "Belum dicatat"}</dd>
              </div>
              <div>
                <dt className="text-stone-500 dark:text-stone-400">Jadwal berikutnya</dt>
                <dd className="mt-0.5 font-semibold">{nextDue ? formatDateID(nextDue, { day: "numeric", month: "long" }) : `Setiap ${item.intervalDays} hari`}</dd>
              </div>
            </dl>
          </section>

          <div className="space-y-2">
            <button
              type="button"
              onClick={onClean}
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 text-sm font-semibold text-white transition-colors hover:bg-plum disabled:opacity-60 dark:bg-white dark:text-ink dark:hover:bg-lavender"
            >
              {busy ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
              )}
              Sudah dibersihkan
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={onEdit} className="rounded-full border border-stone-200 py-2.5 text-sm font-semibold hover:border-ink dark:border-stone-700 dark:hover:border-white">
                Ubah
              </button>
              <button
                type="button"
                onClick={onToggleReminder}
                aria-pressed={item.remindersOn}
                className={`rounded-full border py-2.5 text-sm font-semibold transition-colors ${item.remindersOn ? "border-plum/30 bg-lavender-soft text-plum dark:border-lavender/30 dark:bg-stone-800 dark:text-lavender" : "border-stone-200 text-stone-500 dark:border-stone-700"}`}
              >
                {item.remindersOn ? "Pengingat aktif" : "Pengingat mati"}
              </button>
            </div>
          </div>

          {/* Tips sesuai jenis */}
          <section className="rounded-2xl bg-lavender-soft/60 p-4 dark:bg-stone-800/60">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Swatch type={type} size={22} /> Cara rawat {profile.short.toLowerCase()}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-stone-600 dark:text-stone-300">
              <li className="flex gap-2">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-plum dark:bg-lavender" />
                {type === "mutiara" ? "Jangan direndam. Oles dengan sikat yang dibasahi Natural Jewelry Wash, lalu lap sampai kering." : `Rendam dengan Natural Jewelry Wash ${profile.soak}, sikat lembut, lalu bilas.`}
              </li>
              {profile.avoid.slice(0, 2).map((a) => (
                <li key={a} className="flex gap-2">
                  <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-rose-400" />
                  Hindari: {a.charAt(0).toLowerCase() + a.slice(1)}
                </li>
              ))}
            </ul>
            <Link href="/dashboard/cek-kilau" className="mt-3 inline-block text-xs font-semibold text-plum dark:text-lavender">Cek kondisinya lebih detail di Cek Kilau →</Link>
          </section>

          {/* Riwayat */}
          <section>
            <h3 className="flex items-center justify-between text-sm font-semibold">
              Riwayat perawatan
              <span className="text-xs font-medium text-stone-500">{item.cleanCount}× dirawat</span>
            </h3>
            {item.history.length === 0 ? (
              <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">Belum ada catatan. Tandai setelah membersihkannya.</p>
            ) : (
              <ol className="mt-3 space-y-0">
                {item.history.map((h, i) => (
                  <li key={h} className="relative flex items-center gap-3 pb-3 pl-5 last:pb-0">
                    {i < item.history.length - 1 && <span aria-hidden="true" className="absolute left-[5px] top-3 h-full w-px bg-stone-200 dark:bg-stone-700" />}
                    <span aria-hidden="true" className={`absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 ${i === 0 ? "border-plum bg-plum dark:border-lavender dark:bg-lavender" : "border-stone-300 bg-white dark:border-stone-600 dark:bg-stone-900"}`} />
                    <span className="text-sm">{formatDateID(h, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {item.notes && <p className="rounded-2xl border border-stone-200/80 p-4 text-sm italic text-stone-600 dark:border-stone-800 dark:text-stone-300">“{item.notes}”</p>}
        </div>
      </div>
    </div>
  );
}

const todayISO = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

function ItemDialog({
  item,
  onClose,
  onSaved,
  onDeleted,
}: {
  item: ItemDTO | null;
  onClose: () => void;
  onSaved: (dto: ItemDTO, isNew: boolean) => void;
  onDeleted: (id: string) => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [type, setType] = useState<JewelryType | null>(item && isJewelryType(item.type) ? item.type : null);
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
    if (!name.trim() || CARE_PROFILES.some((p) => name === `${p.short} saya`)) setName(`${CARE_MAP[t].short} saya`);
  };

  const save = () =>
    startTransition(async () => {
      if (!type) {
        toast.error("Pilih jenis perhiasan.");
        return;
      }
      const input = { name, type, intervalDays, photoUrl, notes, remindersOn, lastCleaned: lastMode === "date" ? lastDate : lastMode };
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
    "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60 dark:border-stone-700 dark:bg-stone-950 dark:focus:ring-amber-900/40";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="item-dialog-title">
      <button type="button" aria-label="Tutup" onClick={onClose} className="absolute inset-0 bg-ink/50 backdrop-blur-sm" />
      <div className="relative flex max-h-[92svh] w-full max-w-xl flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl dark:bg-stone-900 sm:rounded-[1.75rem]">
        <div className="flex items-center justify-between border-b border-stone-200/80 px-6 py-4 dark:border-stone-800">
          <h2 id="item-dialog-title" className="text-lg font-semibold">{item ? "Ubah koleksi" : "Tambah koleksi"}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-9 w-9 place-items-center rounded-full hover:bg-stone-100 dark:hover:bg-stone-800">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-600 dark:text-stone-300">Jenis</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CARE_PROFILES.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={type === p.key}
                  onClick={() => chooseType(p.key)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    type === p.key ? "border-plum bg-lavender-soft/70 dark:border-lavender dark:bg-stone-800" : "border-stone-200 hover:border-stone-300 dark:border-stone-700"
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
                <span className="mb-1.5 block text-sm font-medium text-stone-600 dark:text-stone-300">Nama</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="mis. Cincin perak dari Ibu" className={inputCls} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-stone-600 dark:text-stone-300">Catatan (opsional)</span>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} rows={2} placeholder="mis. Dipakai setiap hari kerja" className={`${inputCls} resize-none`} />
              </label>
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-600 dark:text-stone-300">Bersihkan setiap</legend>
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
                    intervalDays === d ? "border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink" : "border-stone-200 hover:border-stone-400 dark:border-stone-700"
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
              <legend className="mb-2 text-sm font-medium text-stone-600 dark:text-stone-300">Terakhir dibersihkan</legend>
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
                      lastMode === k ? "border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink" : "border-stone-200 hover:border-stone-400 dark:border-stone-700"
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

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-mist px-4 py-3 dark:bg-stone-800/60">
            <span>
              <span className="block text-sm font-semibold">Pengingat email</span>
              <span className="block text-xs text-stone-500 dark:text-stone-400">Kami kirim email saat jadwalnya tiba.</span>
            </span>
            <input type="checkbox" checked={remindersOn} onChange={(e) => setRemindersOn(e.target.checked)} className="peer sr-only" />
            <span aria-hidden="true" className="relative h-6 w-11 flex-shrink-0 rounded-full bg-stone-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-plum peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-amber-200 dark:bg-stone-600 dark:peer-checked:bg-lavender" />
          </label>
        </div>

        <div className="flex items-center gap-2 border-t border-stone-200/80 px-6 py-4 dark:border-stone-800">
          {item &&
            (confirmDelete ? (
              <span className="flex items-center gap-2 text-sm">
                <span className="text-stone-500">Hapus?</span>
                <button type="button" onClick={remove} disabled={pending} className="rounded-full bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700">Ya, hapus</button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full px-3 py-2 text-xs font-semibold text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800">Batal</button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-full px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">Hapus</button>
            ))}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">Batal</button>
            <button type="button" onClick={save} disabled={pending || !type || !name.trim()} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-plum disabled:opacity-40 dark:bg-white dark:text-ink">
              {pending ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
