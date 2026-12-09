"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { MetalQuote } from "../../../lib/metal-prices";
import { MONTH_NAMES, isZodiacKey, readingFor, zodiacFor, type ZodiacKey } from "../../../lib/zodiac";

const rupiah = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;
const glyph = (s: string) => `${s}︎`;
const INGOT = "linear-gradient(135deg,#fbf0cf 0%,#ecd08a 30%,#fff5d8 48%,#d7ad5c 70%,#f1dba0 100%)";

/**
 * Harga emas & perak per gram, diambil di browser dari /api/harga-logam
 * supaya Beranda tidak ikut lambat kalau sumber harga sedang lelet.
 */
export function GoldWidget() {
  const [quote, setQuote] = useState<MetalQuote | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/harga-logam", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((q: MetalQuote) => setQuote(q))
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      });
    return () => ctrl.abort();
  }, []);

  const time = quote
    ? new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(quote.updatedAt))
    : null;

  return (
    <Link
      href="/dashboard/harga-emas"
      className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] p-5 text-[#3b2a10] shadow-[0_24px_40px_-28px_rgba(120,80,10,0.9)] ring-1 ring-[#b48a45]/30"
      style={{ background: INGOT }}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-4 select-none font-serif text-[110px] italic leading-none text-[#8a6a32]/10">Au</span>

      <p className="relative flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#6d4f17]">
        Harga emas hari ini
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-2 py-0.5 text-[9.5px] tracking-wider text-emerald-700">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          Live
        </span>
      </p>

      <div className="relative mt-4 flex-1" aria-live="polite">
        {quote ? (
          <>
            <p className="font-serif text-[2rem] leading-none tracking-tight">{rupiah(quote.goldIdrGram)}</p>
            <p className="mt-1.5 text-xs font-semibold text-[#6d4f17]">per gram · emas murni 24K</p>
            <p className="mt-4 flex items-center justify-between rounded-2xl bg-white/45 px-3 py-2 text-xs">
              <span className="font-semibold">Perak murni</span>
              <span className="font-mono font-semibold">{rupiah(quote.silverIdrGram)}/g</span>
            </p>
          </>
        ) : failed ? (
          <p className="text-sm leading-relaxed">Harga belum bisa dimuat. Buka halaman Harga Emas untuk mencoba lagi.</p>
        ) : (
          <div aria-label="Memuat harga" className="space-y-2.5">
            <span className="block h-8 w-44 animate-pulse rounded-lg bg-white/50" />
            <span className="block h-3 w-32 animate-pulse rounded bg-white/40" />
            <span className="mt-4 block h-9 w-full animate-pulse rounded-2xl bg-white/40" />
          </div>
        )}
      </div>

      <p className="relative mt-4 flex items-center justify-between text-xs">
        <span className="text-[#6d4f17]">{time ? `Diperbarui ${time} WIB` : "Spot dunia × kurs rupiah"}</span>
        <span className="font-semibold group-hover:underline">Kalkulator →</span>
      </p>
    </Link>
  );
}

const STARS = [
  [8, 14, 1.5], [18, 70, 1], [30, 30, 1.5], [44, 86, 1], [58, 12, 2], [66, 58, 1], [78, 26, 1.5], [88, 76, 1], [94, 44, 1.5], [24, 50, 1],
] as const;

/** Zodiak & perhiasan bulan ini. Memakai zodiak yang pernah dipilih di halaman Zodiak Kilau. */
export function ZodiacWidget({ year, month, day }: { year: number; month: number; day: number }) {
  const season = zodiacFor(month, day).key;
  const [key, setKey] = useState<ZodiacKey>(season);
  const [mine, setMine] = useState(false);

  useEffect(() => {
    // Baca pilihan tersimpan setelah hydrate supaya HTML server & browser sama.
    const t = setTimeout(() => {
      try {
        const saved = localStorage.getItem("cleanova:zodiak");
        if (isZodiacKey(saved)) {
          setKey(saved);
          setMine(true);
        }
      } catch {
        /* localStorage tidak tersedia */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const r = readingFor(key, year, month);
  const monthShort = MONTH_NAMES[month - 1].slice(0, 3);

  return (
    <Link
      href="/dashboard/zodiak"
      className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] p-5 text-white shadow-[0_24px_40px_-28px_rgba(42,23,72,0.9)]"
      style={{ background: "radial-gradient(90% 80% at 85% 0%, #4b2f86 0%, #24123f 60%, #160a2a 100%)" }}
    >
      {STARS.map(([x, y, s], i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute animate-twinkle rounded-full bg-white"
          style={{ left: `${x}%`, top: `${y}%`, width: s * 2, height: s * 2, animationDelay: `${(i % 5) * 0.6}s` }}
        />
      ))}

      <p className="relative text-[10px] font-bold uppercase tracking-[0.2em] text-[#e9cf8f]">{mine ? "Zodiakmu" : "Musim zodiak"} · {r.monthName}</p>
      <div className="relative mt-4 flex items-center gap-4">
        <span
          aria-hidden="true"
          className="grid h-16 w-16 flex-shrink-0 place-items-center rounded-full font-serif text-4xl text-[#f3dc9f] ring-1 ring-[#e9cf8f]/40 transition-transform duration-500 group-hover:rotate-12"
          style={{ background: "radial-gradient(circle at 35% 30%, rgba(243,220,159,0.25), rgba(255,255,255,0.04) 70%)" }}
        >
          {glyph(r.zodiac.symbol)}
        </span>
        <div className="min-w-0">
          <p className="font-serif text-2xl leading-tight">{r.zodiac.name}</p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-white/70">
            {r.look.piece} · {r.look.metal.toLowerCase()}
          </p>
        </div>
      </div>

      <div className="relative mt-auto flex items-end justify-between gap-3 pt-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50">Warna hoki</p>
          <p className="mt-1.5 flex -space-x-1.5">
            {r.zodiac.colors.map((c) => (
              <span key={c.name} title={c.name} className="h-6 w-6 rounded-full ring-2 ring-[#24123f]" style={{ background: c.hex }} />
            ))}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50">Hari baik</p>
          <p className="mt-1 font-serif text-lg leading-none text-[#f3dc9f]">
            {r.luckyDays.join(" · ")} <span className="text-xs text-white/60">{monthShort}</span>
          </p>
        </div>
      </div>
      <p className="relative mt-4 text-xs font-semibold text-lavender group-hover:underline">{mine ? "Lihat ramalan lengkap →" : "Pilih zodiakmu →"}</p>
    </Link>
  );
}
