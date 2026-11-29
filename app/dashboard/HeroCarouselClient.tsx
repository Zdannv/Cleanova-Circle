"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import LazyVideo from "../../components/LazyVideo";

export type SpotlightItem = {
  type: "video" | "article";
  href: string;
  title: string;
  tag: string;
  description?: string;
  image?: string | null;
  /** Diisi untuk video file (MP4) agar diputar langsung di spotlight. */
  videoSrc?: string | null;
  vertical?: boolean;
};

export default function HeroCarouselClient({ items, compact = false }: { items: SpotlightItem[]; compact?: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const count = items.length;

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    timer.current = setInterval(() => setIndex((i) => (i + 1) % count), 8000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [count, paused]);

  if (count === 0) return null;
  const item = items[index];
  const isVideo = item.type === "video";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Konten unggulan"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`relative overflow-hidden rounded-[1.75rem] bg-plum-deep text-white ${compact ? "h-full" : ""}`}
    >
      <div key={index} className={`relative animate-rise ${compact ? "aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[460px]" : "aspect-[4/5] sm:aspect-[16/9] lg:aspect-[21/9]"}`}>
        {/* Latar */}
        {item.image && (
          <Image
            src={item.image}
            alt=""
            fill
            unoptimized
            priority={index === 0}
            sizes="100vw"
            className={`object-cover ${item.vertical ? "sm:scale-110 sm:blur-2xl sm:opacity-60" : ""}`}
          />
        )}

        {/* Video vertikal: penuh di HP, bingkai di kanan pada layar lebar */}
        {item.videoSrc && item.vertical && (
          <>
            <div className="absolute inset-0 sm:hidden">
              <LazyVideo eager src={item.videoSrc} poster={item.image || undefined} className="h-full w-full object-cover" />
            </div>
            <div className="absolute right-6 top-1/2 hidden aspect-[9/16] h-[84%] -translate-y-1/2 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/20 sm:block lg:right-14">
              <LazyVideo eager src={item.videoSrc} poster={item.image || undefined} className="h-full w-full object-cover" />
            </div>
          </>
        )}
        {item.videoSrc && !item.vertical && (
          <div className="absolute inset-0">
            <LazyVideo eager src={item.videoSrc} poster={item.image || undefined} className="h-full w-full object-cover" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-plum-deep/95 via-plum-deep/30 to-transparent sm:bg-gradient-to-r sm:from-plum-deep/90 sm:via-plum-deep/45 sm:to-transparent" />

        <div className="absolute inset-x-0 bottom-0 p-6 sm:inset-y-0 sm:right-auto sm:flex sm:max-w-[58%] sm:flex-col sm:justify-end sm:p-10 lg:p-12">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender backdrop-blur-sm">
            {isVideo ? (
              <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            ) : null}
            {item.tag}
          </span>
          <h2 className={`display mt-4 text-3xl sm:text-4xl text-balance ${compact ? "" : "lg:text-5xl"}`}>{item.title}</h2>
          {item.description && (
            <p className="mt-3 hidden max-w-lg text-sm leading-relaxed text-white/80 sm:line-clamp-2 sm:block">{item.description}</p>
          )}
          <Link
            href={item.href}
            className="group mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink hover:bg-lavender transition-colors"
          >
            {isVideo ? "Tonton sekarang" : "Baca artikel"}
            <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>
        </div>
      </div>

      {count > 1 && (
        <div className="absolute right-5 top-5 flex items-center gap-2 sm:bottom-6 sm:top-auto sm:right-auto sm:left-10 lg:left-12">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Sebelumnya"
            className="grid h-9 w-9 place-items-center rounded-full bg-white/15 backdrop-blur-sm hover:bg-white/30 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
          </button>
          <div className="flex items-center gap-1.5 px-1">
            {items.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Slide ${i + 1}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-1.5 bg-white/45 hover:bg-white/70"}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Berikutnya"
            className="grid h-9 w-9 place-items-center rounded-full bg-white/15 backdrop-blur-sm hover:bg-white/30 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
          </button>
        </div>
      )}
    </section>
  );
}
