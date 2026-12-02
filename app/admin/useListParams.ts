"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Patch = Record<string, string | null>;

/** Filter, pencarian, dan halaman daftar admin disimpan di URL; datanya diambil ulang dari server. */
export function useListParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  const href = (patch: Patch) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
  const go = (patch: Patch) => start(() => router.replace(href(patch), { scroll: false }));
  return { params, href, go, pending };
}

/** Kotak cari yang menulis `?q=` setelah pengguna berhenti mengetik, dan kembali ke halaman 1. */
export function useSearchBox(go: (patch: Patch) => void, initial: string) {
  const [value, setValue] = useState(initial);
  const latest = useRef(go);
  const sent = useRef(initial);
  useEffect(() => {
    latest.current = go;
  });
  useEffect(() => {
    const q = value.trim();
    if (q === sent.current) return;
    const t = setTimeout(() => {
      sent.current = q;
      latest.current({ q: q || null, hal: null });
    }, 350);
    return () => clearTimeout(t);
  }, [value]);
  return [value, setValue] as const;
}
