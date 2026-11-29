"use client";

import { useRef, useState } from "react";
import Image from "next/image";

/** Perbandingan foto sebelum–sesudah yang bisa digeser (mouse, sentuh, atau panah keyboard). */
export default function BeforeAfter({
  before,
  after,
  alt,
  className = "aspect-[4/5]",
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
}: {
  before: string;
  after: string;
  alt: string;
  className?: string;
  sizes?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [pos, setPos] = useState(50);

  const update = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };

  return (
    <div
      ref={ref}
      className={`group relative cursor-ew-resize touch-pan-y select-none overflow-hidden bg-lavender-soft dark:bg-stone-800 ${className}`}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && update(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      <Image src={after} alt={`${alt} — sesudah`} fill unoptimized sizes={sizes} draggable={false} className="pointer-events-none object-cover" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Image src={before} alt={`${alt} — sebelum`} fill unoptimized sizes={sizes} draggable={false} className="pointer-events-none object-cover" />
      </div>

      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm transition-opacity" style={{ opacity: pos > 18 ? 1 : 0 }}>
        Sebelum
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-plum backdrop-blur-sm transition-opacity" style={{ opacity: pos < 82 ? 1 : 0 }}>
        Sesudah
      </span>

      <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(0,0,0,0.35)]" style={{ left: `${pos}%` }}>
        <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-plum shadow-lg ring-4 ring-white/30 transition-transform group-active:scale-90">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15 4.5 12l3.75-3M15.75 9l3.75 3-3.75 3" />
          </svg>
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(pos)}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`Geser untuk membandingkan sebelum dan sesudah: ${alt}`}
        className="peer sr-only"
      />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] ring-inset peer-focus-visible:ring-4 peer-focus-visible:ring-amber-300" />
    </div>
  );
}
