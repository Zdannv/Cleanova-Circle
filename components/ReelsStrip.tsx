"use client";

import { useEffect, useRef, useState } from "react";

export type Reel = {
  src: string;
  poster: string;
  caption: string;
};

/**
 * Deretan video vertikal ala Reels. Diputar tanpa suara saat terlihat;
 * ketuk ikon speaker untuk menyalakan suara (hanya satu video bersuara).
 */
export default function ReelsStrip({ reels }: { reels: Reel[] }) {
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [soundOn, setSoundOn] = useState<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) video.play().catch(() => {});
          else video.pause();
        }
      },
      { threshold: 0.4 }
    );
    videoRefs.current.forEach((v) => v && observer.observe(v));
    return () => observer.disconnect();
  }, []);

  // Atribut `muted` tidak selalu tersinkron lewat props, jadi set langsung ke elemen.
  useEffect(() => {
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      v.muted = soundOn !== i;
      if (soundOn === i) v.play().catch(() => {});
    });
  }, [soundOn]);

  return (
    <div className="-mx-4 sm:-mx-6 lg:-mx-10 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ul className="flex w-max snap-x snap-mandatory gap-3 px-4 sm:gap-4 sm:px-6 lg:px-10">
        {reels.map((reel, i) => {
          const isOn = soundOn === i;
          return (
            <li key={reel.src} className="relative w-[62vw] max-w-[280px] sm:w-[240px] lg:w-[260px] shrink-0 snap-start">
              <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-stone-900">
                <video
                  ref={(el) => {
                    videoRefs.current[i] = el;
                  }}
                  className="absolute inset-0 h-full w-full object-cover"
                  poster={reel.poster}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-label={reel.caption}
                >
                  <source src={reel.src} type="video/mp4" />
                </video>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />
                <button
                  type="button"
                  onClick={() => setSoundOn(isOn ? null : i)}
                  aria-pressed={isOn}
                  aria-label={isOn ? "Matikan suara" : "Nyalakan suara"}
                  className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
                >
                  {isOn ? (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                    </svg>
                  )}
                </button>
                <p className="absolute inset-x-0 bottom-0 p-4 text-sm font-medium text-white">{reel.caption}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
