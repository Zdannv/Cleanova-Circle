"use client";

import { useEffect, useRef, useState } from "react";

export type TrendPoint = { label: string; range: string; value: number };

const compact = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("id-ID");

/** Grafik kolom satu seri (tanpa legenda — judul kartu yang menamai seri), dengan tooltip hover/fokus dan tabel tersembunyi untuk pembaca layar. */
export default function TrendChart({ data, unit, title }: { data: TrendPoint[]; unit: "rupiah" | "count"; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(560);
  // viewBox mengikuti lebar kontainer sehingga teks sumbu tetap 11px, tidak ikut mengecil.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(240, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 190;
  const PAD = { top: 12, right: 8, bottom: 26, left: 44 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const max = Math.max(...data.map((d) => d.value), 0);
  const step = niceStep(max / 2 || 1, unit);
  const top = Math.max(step * 2, unit === "count" ? 2 : step);
  const empty = max === 0;
  const ticks = empty ? [0] : [0, top / 2, top];
  const band = innerW / data.length;
  const barW = Math.min(24, band * 0.56);
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const fmtTick = (v: number) => (unit === "rupiah" ? (v >= 10000 ? compact.format(v) : full.format(v)) : full.format(v));
  const fmtValue = (v: number) => (unit === "rupiah" ? `Rp${full.format(v)}` : `${full.format(v)} member`);
  const r = 4;

  return (
    <div ref={wrap} className="relative">
      {empty && (
        <p className="pointer-events-none absolute inset-x-0 top-[38%] text-center text-sm text-stone-400">
          {unit === "rupiah" ? "Belum ada penjualan lunas di periode ini." : "Belum ada akun baru di periode ini."}
        </p>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block h-auto max-w-full overflow-visible" role="img" aria-label={title}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="stroke-stone-200 dark:stroke-stone-800" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-stone-400 text-[11px]">
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = PAD.left + band * i + band / 2;
          const x = cx - barW / 2;
          const h = Math.max(0, y(0) - y(d.value));
          const yt = y(d.value);
          const rr = Math.min(r, h);
          // Kolom dengan ujung data membulat 4px dan pangkal persegi di garis dasar.
          const path =
            h > 0
              ? `M${x},${y(0)} V${yt + rr} Q${x},${yt} ${x + rr},${yt} H${x + barW - rr} Q${x + barW},${yt} ${x + barW},${yt + rr} V${y(0)} Z`
              : "";
          const isActive = active === i;
          return (
            <g key={d.range}>
              {path && <path d={path} className={`transition-opacity ${active == null || isActive ? "opacity-100" : "opacity-45"} fill-amber-600 dark:fill-amber-500`} />}
              {(band >= 52 || (data.length - 1 - i) % 2 === 0 || isActive) && (
                <text x={cx} y={H - 8} textAnchor="middle" className={`text-[11px] ${isActive ? "fill-ink dark:fill-white" : "fill-stone-400"}`}>
                  {d.label}
                </text>
              )}
              <rect
                x={PAD.left + band * i}
                y={PAD.top}
                width={band}
                height={innerH}
                fill="transparent"
                tabIndex={0}
                aria-label={`${d.range}: ${fmtValue(d.value)}`}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="cursor-default outline-none"
              />
            </g>
          );
        })}
      </svg>

      {active != null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-stone-700 dark:bg-stone-900"
          style={{ left: `${((PAD.left + band * active + band / 2) / W) * 100}%`, top: `${(Math.min(y(data[active].value), y(0) - 8) / H) * 100}%` }}
        >
          <p className="font-semibold text-ink dark:text-white">{fmtValue(data[active].value)}</p>
          <p className="text-stone-500">{data[active].range}</p>
        </div>
      )}

      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Minggu</th>
            <th>Nilai</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.range}>
              <td>{d.range}</td>
              <td>{fmtValue(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function niceStep(raw: number, unit: "rupiah" | "count") {
  if (unit === "count") return Math.max(1, Math.ceil(raw));
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return nice * pow;
}
