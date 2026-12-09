"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { id: string; type: string; title: string; body: string; href: string | null; read: boolean; createdAt: string };
type Data = { unread: number; due: number; now: number; items: Item[] };

const ICON: Record<string, string> = {
  "glow-approved": "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z",
  "glow-rejected": "M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z",
  "glow-reaction": "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z",
  "comment-reply": "M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z",
  order: "m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z",
  "review-request": "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z",
  "admin-collab": "M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z",
  badge: "M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 0 1-.982-3.172M9.497 14.25a7.454 7.454 0 0 0 .981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 0 0 7.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 0 0 2.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 0 1 2.916.52 6.003 6.003 0 0 1-5.395 4.972m0 0a6.726 6.726 0 0 1-2.749 1.35m0 0a6.772 6.772 0 0 1-3.044 0",
};
const BELL = "M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0";

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} mnt`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} hari`;
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(new Date(iso));
}

/** Lonceng notifikasi di top bar Circle. Data diambil ulang setiap pindah halaman. */
export default function NotificationBell() {
  const pathname = usePathname();
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } catch {
      /* offline — biarkan */
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(load, 0);
    return () => window.clearTimeout(t);
  }, [load, pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    // Buka panel = semua dianggap dibaca (sorotan "baru" tetap terlihat sampai panel ditutup).
    if (next && data?.unread) {
      fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) }).catch(() => {});
      setData((d) => (d ? { ...d, unread: 0 } : d));
    }
    if (!next) setData((d) => (d ? { ...d, items: d.items.map((i) => ({ ...i, read: true })) } : d));
  };

  const unread = data?.unread ?? 0;
  const items = data?.items ?? [];

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `Notifikasi, ${unread} baru` : "Notifikasi"}
        aria-expanded={open}
        className="relative grid h-9 w-9 place-items-center rounded-full text-stone-600 hover:bg-stone-200/60 md:h-10 md:w-10"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d={BELL} />
        </svg>
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-mist">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xl animate-rise [animation-duration:250ms] md:absolute md:inset-x-auto md:right-0 md:top-12 md:w-[380px]">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5">
            <p className="font-semibold">Notifikasi</p>
            {data && <p className="text-xs text-stone-400">{items.length ? `${items.length} terbaru` : ""}</p>}
          </div>
          <div className="max-h-[min(70svh,480px)] overflow-y-auto">
            {data && data.due > 0 && (
              <Link href="/dashboard/lemari" onClick={() => setOpen(false)} className="flex items-center gap-3 border-b border-stone-100 bg-lavender-soft/60 px-5 py-3.5 hover:bg-lavender-soft">
                <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-plum text-white">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d={BELL} /></svg>
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-semibold">{data.due} perhiasan waktunya dirawat</span>
                  <span className="block text-xs text-stone-500">Buka Lemari & tandai setelah dibersihkan</span>
                </span>
              </Link>
            )}
            {!data ? (
              <p className="px-5 py-8 text-center text-sm text-stone-400">Memuat…</p>
            ) : items.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-semibold">Belum ada notifikasi</p>
                <p className="mt-1 text-xs text-stone-500">Kabar Galeri Kilau, balasan komentar, dan status pesanan akan muncul di sini.</p>
              </div>
            ) : (
              <ul className="divide-y divide-stone-100">
                {items.map((n) => {
                  const body = (
                    <>
                      <span className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-full ${n.read ? "bg-stone-100 text-stone-500" : "bg-lavender-soft text-plum"}`}>
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d={ICON[n.type] ?? BELL} />
                        </svg>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm leading-snug ${n.read ? "text-stone-600" : "font-semibold text-ink"}`}>{n.title}</span>
                        {n.body && <span className="mt-0.5 block text-xs leading-relaxed text-stone-500 line-clamp-2">{n.body}</span>}
                        <span className="mt-1 block text-[11px] text-stone-400">{ago(n.createdAt, data.now)}</span>
                      </span>
                      {!n.read && <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-plum" aria-label="Baru" />}
                    </>
                  );
                  return (
                    <li key={n.id}>
                      {n.href && /^https?:\/\//.test(n.href) ? (
                        // Link keluar (mis. WhatsApp pengirim kolaborasi) dibuka di tab baru.
                        <a href={n.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="flex gap-3 px-5 py-3.5 hover:bg-mist">{body}</a>
                      ) : n.href ? (
                        <Link href={n.href} onClick={() => setOpen(false)} className="flex gap-3 px-5 py-3.5 hover:bg-mist">{body}</Link>
                      ) : (
                        <div className="flex gap-3 px-5 py-3.5">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
