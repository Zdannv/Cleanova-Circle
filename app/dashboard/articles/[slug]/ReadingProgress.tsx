"use client";

import { useEffect, useState } from "react";

/** Garis tipis di atas layar yang terisi seiring artikel dibaca. */
export default function ReadingProgress({ targetId }: { targetId: string }) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.getElementById(targetId);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const done = Math.min(1, Math.max(0, -rect.top / Math.max(1, total)));
      setPct(Math.round(done * 100));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    // Dasbor menggulir di dalam <main>, bukan window: tangkap scroll dari elemen mana pun.
    const opts = { passive: true, capture: true } as const;
    document.addEventListener("scroll", onScroll, opts);
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("scroll", onScroll, opts);
      window.removeEventListener("resize", onScroll);
    };
  }, [targetId]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-1">
      <div className="h-full origin-left bg-gradient-to-r from-plum via-amber-500 to-[#d1ad66] transition-[width] duration-150" style={{ width: `${pct}%` }} />
    </div>
  );
}
