"use client";

import { useEffect, useRef } from "react";

type LazyVideoProps = {
  src: string;
  poster?: string;
  className?: string;
  /** Muat langsung (untuk hero). Selain itu video baru diunduh saat mendekati layar. */
  eager?: boolean;
  /** Label aksesibilitas. Tanpa label, video dianggap dekoratif. */
  label?: string;
};

/**
 * Video loop tanpa suara yang hanya diputar saat terlihat di layar,
 * dan berhenti saat di-scroll lewat — hemat kuota & baterai.
 * Pengguna dengan "reduce motion" hanya melihat poster.
 */
export default function LazyVideo({ src, poster, className = "", eager = false, label }: LazyVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { rootMargin: "240px 0px" }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      poster={poster}
      muted
      loop
      playsInline
      preload={eager ? "auto" : "none"}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
