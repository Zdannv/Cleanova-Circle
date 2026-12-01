"use client";

import { toast } from "sonner";

/** Bagikan versi publik artikel (/artikel/<slug>) — bisa dibuka siapa saja & mengajak daftar. */
export default function ShareActions({ title, slug }: { title: string; slug: string }) {
  const handleShare = async () => {
    const url = `${window.location.origin}/artikel/${slug}`;
    if (navigator.share) {
      await navigator.share({ title, text: `${title} — Cleanova`, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link artikel disalin.");
    } catch {
      toast.error("Gagal menyalin link.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-lavender-soft hover:text-plum dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
    >
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
      </svg>
      Bagikan
    </button>
  );
}
