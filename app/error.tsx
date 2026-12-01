"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-[70svh] place-items-center px-4 py-16 font-sans">
      <div className="w-full max-w-md rounded-[2rem] border border-stone-200/80 bg-white p-8 text-center shadow-xl shadow-plum/5 sm:p-10 dark:border-stone-800 dark:bg-stone-900">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-lavender-soft text-plum dark:bg-stone-800 dark:text-lavender">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
        </span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Ada yang tidak beres.</h1>
        <p className="mt-2 leading-relaxed text-stone-500 dark:text-stone-400">
          Halaman ini gagal dimuat. Biasanya cukup dicoba lagi — kalau terus terjadi, kabari kami.
        </p>
        {error.digest && <p className="mt-3 font-mono text-xs text-stone-400">Kode: {error.digest}</p>}
        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => unstable_retry()} className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">
            Coba lagi
          </button>
          <Link href="/" className="rounded-full px-6 py-3 text-sm font-semibold text-stone-500 hover:text-ink dark:hover:text-white">
            Ke beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
