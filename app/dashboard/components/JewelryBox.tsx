import Image from "next/image";
import type { CareStatus, JewelryType } from "../../../lib/care";
import { SWATCH, typePhoto } from "./Swatch";
import { shelfOf, shelfPhoto, type ShelfKey } from "../../../lib/lemari";

/**
 * Kotak perhiasan berlapis beludru: cangkang kulit dengan jahitan emas, plakat kuningan,
 * dan sekat-sekat beludru. Komponen presentasional — aman dipakai di server maupun klien.
 */

const BRASS = "linear-gradient(135deg,#f6e7bf 0%,#d1ad66 38%,#f8ebc6 55%,#b48a45 78%,#e8d29c 100%)";

export function BoxShell({
  title,
  subtitle,
  compact = false,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  compact?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative ${compact ? "rounded-[1.75rem] p-2.5" : "rounded-[2.25rem] p-3 sm:p-4"} shadow-[0_30px_60px_-30px_rgba(42,23,72,0.8)] ${className}`}
      style={{
        background: "radial-gradient(120% 90% at 20% 0%, #4b2c7d 0%, #2a1748 55%, #1b0d30 100%)",
        outline: "1px dashed rgba(217,184,120,0.35)",
        outlineOffset: compact ? "-6px" : "-9px",
      }}
    >
      {/* Plakat kuningan */}
      <div className={`relative flex justify-center ${compact ? "pb-2.5 pt-1" : "pb-3 pt-1 sm:pb-4"}`}>
        <div
          className={`relative rounded-lg text-center shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.7)] ${compact ? "px-4 py-1.5" : "px-6 py-2 sm:px-8"}`}
          style={{ background: BRASS }}
        >
          <span aria-hidden="true" className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#8a6a32]/60 shadow-[inset_0_1px_1px_rgba(0,0,0,0.4)]" />
          <span aria-hidden="true" className="absolute right-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#8a6a32]/60 shadow-[inset_0_1px_1px_rgba(0,0,0,0.4)]" />
          <p className={`font-serif italic leading-tight text-[#3b2a10] ${compact ? "text-base" : "text-lg sm:text-xl"}`}>{title}</p>
          {subtitle && <p className={`font-semibold uppercase text-[#5c4520] ${compact ? "text-[8px] tracking-[0.18em]" : "mt-0.5 text-[9px] tracking-[0.22em] sm:text-[10px]"}`}>{subtitle}</p>}
        </div>
      </div>

      {/* Lapisan beludru */}
      <div className={`relative overflow-hidden ${compact ? "rounded-[1.25rem] p-2.5" : "rounded-[1.6rem] p-3 sm:p-5"}`} style={{ backgroundImage: "url(/media/velvet.jpg)", backgroundSize: "cover", backgroundPosition: "center" }}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#24104a]/55" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 shadow-[inset_0_18px_36px_rgba(0,0,0,0.55),inset_0_-10px_24px_rgba(0,0,0,0.35)]" />
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}

/** Warna cincin "sisa kilau" per status. */
const RING: Record<CareStatus["state"], { stroke: string; glow: string; label: string }> = {
  aman: { stroke: "#c9c6ee", glow: "", label: "text-plum" },
  segera: { stroke: "#f3d38a", glow: "", label: "text-amber-800" },
  "hari-ini": { stroke: "#f5b971", glow: "shadow-[0_0_28px_rgba(245,185,113,0.55)]", label: "text-amber-800" },
  terlambat: { stroke: "#fb7185", glow: "shadow-[0_0_28px_rgba(251,113,133,0.5)]", label: "text-rose-700" },
  baru: { stroke: "rgba(255,255,255,0.45)", glow: "", label: "text-plum" },
};

export const isDueState = (s: CareStatus["state"]) => s === "terlambat" || s === "hari-ini" || s === "baru";

/** Isi satu sekat: foto di atas bantalan beludru, cincin sisa kilau, dan label gantung. */
export function Compartment({
  name,
  type,
  photoUrl,
  status,
  statusLabel,
  reminder,
  compact = false,
}: {
  name: string;
  type: JewelryType;
  photoUrl: string | null;
  status: CareStatus;
  statusLabel: string;
  reminder?: boolean;
  compact?: boolean;
}) {
  const ring = RING[status.state];
  const shine = status.state === "baru" ? 1 : Math.max(0, 1 - status.progress);
  const r = 46;
  const c = 2 * Math.PI * r;
  const due = isDueState(status.state);

  return (
    <span
      className={`relative flex w-full flex-col items-center justify-center rounded-2xl text-center ${compact ? "aspect-square p-2" : "aspect-[4/5] p-3 sm:p-4"}`}
      style={{
        background: "linear-gradient(180deg, rgba(14,4,30,0.42), rgba(40,16,74,0.28))",
        boxShadow: "inset 0 10px 18px rgba(0,0,0,0.55), inset 0 -1px 0 rgba(255,255,255,0.08), 0 1px 0 rgba(255,255,255,0.07)",
      }}
    >
      {/* Bantalan + foto */}
      <span className={`relative aspect-square ${compact ? "w-[78%]" : "w-[64%]"}`}>
        <span aria-hidden="true" className={`absolute inset-[6%] rounded-full ${ring.glow} ${due && status.state !== "baru" ? "animate-pulse" : ""}`} />
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3.5" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={ring.stroke}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={status.state === "baru" ? "4 6" : `${Math.max(0.001, shine) * c} ${c}`}
            className="transition-[stroke-dasharray] duration-700"
          />
        </svg>
        <span
          className="absolute inset-[11%] overflow-hidden rounded-full ring-2 ring-white/70 shadow-[0_12px_18px_-6px_rgba(0,0,0,0.7)] transition-transform duration-500 group-hover:-translate-y-1"
          style={{ background: SWATCH[type] }}
        >
          <Image src={photoUrl || shelfPhoto(shelfOf({ name, type }), type) || typePhoto(type)} alt="" fill unoptimized={!!photoUrl} sizes={compact ? "96px" : "180px"} className="object-cover" />
        </span>
        {reminder && !compact && (
          <span className="absolute right-[2%] top-[2%] grid h-6 w-6 place-items-center rounded-full bg-white text-plum shadow" title="Pengingat email aktif">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
            </svg>
          </span>
        )}
      </span>

      {/* Label gantung */}
      {!compact ? (
        <span className="relative mt-3 flex max-w-full flex-col items-center sm:mt-4">
          <span aria-hidden="true" className="h-3 w-px bg-[#e9d7a8]/60" />
          <span className="relative max-w-full rounded-md bg-[#f7f1e4] px-3 pb-1.5 pt-2 shadow-[0_8px_16px_-8px_rgba(0,0,0,0.7)]">
            <span aria-hidden="true" className="absolute left-1/2 top-1 h-1 w-1 -translate-x-1/2 rounded-full bg-[#2a1748]/40" />
            <span className="block max-w-[9.5rem] truncate text-xs font-semibold text-[#2a1a10] sm:max-w-[11rem] sm:text-sm">{name}</span>
            <span className={`block whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.08em] sm:text-[10px] sm:tracking-[0.12em] ${ring.label}`}>{statusLabel}</span>
          </span>
        </span>
      ) : (
        <span className="mt-1.5 block max-w-full truncate text-[10px] font-semibold text-white/85">{name}</span>
      )}
    </span>
  );
}

/** Sekat kosong. */
export function EmptySlot({ compact = false, label = "Slot kosong" }: { compact?: boolean; label?: string }) {
  return (
    <span
      className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 text-white/55 transition-colors group-hover:border-white/45 group-hover:text-white/85 ${compact ? "aspect-square" : "aspect-[4/5]"}`}
      style={{ boxShadow: "inset 0 10px 18px rgba(0,0,0,0.45)" }}
    >
      <span className={`grid place-items-center rounded-full border border-current ${compact ? "h-7 w-7" : "h-10 w-10"}`}>
        <svg className={compact ? "h-3.5 w-3.5" : "h-5 w-5"} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
      </span>
      {!compact && <span className="text-xs font-medium">{label}</span>}
    </span>
  );
}

/**
 * Satu barang di rak Lemari: foto bulat dengan cincin "sisa kilau" dan label gantung.
 * `dim` dipakai saat filter aktif (barang tetap di raknya, hanya diredupkan).
 */
export function Piece({
  name,
  type,
  photoUrl,
  status,
  statusLabel,
  reminder,
  dim = false,
  size = 76,
  tag = true,
  shape,
}: {
  name: string;
  type: JewelryType;
  photoUrl: string | null;
  status: CareStatus;
  statusLabel: string;
  reminder?: boolean;
  dim?: boolean;
  size?: number;
  tag?: boolean;
  /** Bentuk barang: tanpa foto, dipakai foto contoh sesuai bentuk & bahannya. */
  shape?: ShelfKey;
}) {
  const ring = RING[status.state];
  const src = photoUrl || (shape && shelfPhoto(shape, type)) || typePhoto(type);
  const shine = status.state === "baru" ? 1 : Math.max(0, 1 - status.progress);
  const r = 46;
  const c = 2 * Math.PI * r;
  const due = isDueState(status.state);

  return (
    <span className={`relative flex flex-col items-center text-center transition-[opacity,filter] duration-300 ${dim ? "opacity-30 grayscale" : ""}`}>
      <span className="relative" style={{ width: size, height: size }}>
        <span aria-hidden="true" className={`absolute inset-[6%] rounded-full ${ring.glow} ${due && status.state !== "baru" ? "animate-pulse" : ""}`} />
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={ring.stroke}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={status.state === "baru" ? "4 6" : `${Math.max(0.001, shine) * c} ${c}`}
            className="transition-[stroke-dasharray] duration-700"
          />
        </svg>
        <span
          className="absolute inset-[10%] overflow-hidden rounded-full ring-2 ring-white/75 shadow-[0_12px_18px_-6px_rgba(0,0,0,0.75)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105"
          style={{ background: SWATCH[type] }}
        >
          <Image src={src} alt="" fill unoptimized={!!photoUrl} sizes={`${size}px`} className="object-cover" />
        </span>
        {reminder && (
          <span className="absolute -right-0.5 top-0 grid h-5 w-5 place-items-center rounded-full bg-white text-plum shadow" title="Pengingat email aktif">
            <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.6} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
            </svg>
          </span>
        )}
      </span>
      {tag && (
        <span className="relative mt-2 flex max-w-full flex-col items-center">
          <span aria-hidden="true" className="h-2 w-px bg-[#e9d7a8]/60" />
          <span className="relative max-w-full rounded-md bg-[#f7f1e4] px-2.5 pb-1 pt-1.5 shadow-[0_8px_14px_-8px_rgba(0,0,0,0.7)]">
            <span className="block max-w-[6.5rem] truncate text-[11px] font-semibold text-[#2a1a10] sm:max-w-[7.5rem] sm:text-xs">{name}</span>
            <span className={`block whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.08em] ${ring.label}`}>{statusLabel}</span>
          </span>
        </span>
      )}
    </span>
  );
}
