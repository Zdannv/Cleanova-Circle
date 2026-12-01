"use client";

import "./globals.css";

export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <html lang="id">
      <body style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
        <title>Terjadi kesalahan · Cleanova</title>
        <main className="grid min-h-svh place-items-center bg-plum-deep px-4 text-center text-white">
          <div className="max-w-md">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-lavender">Cleanova</p>
            <h1 className="mt-6 text-3xl font-bold tracking-tight">Situs sedang bermasalah.</h1>
            <p className="mt-3 text-white/70">Maaf, ada gangguan di sisi kami. Coba muat ulang sebentar lagi.</p>
            {error.digest && <p className="mt-3 font-mono text-xs text-white/40">Kode: {error.digest}</p>}
            <button type="button" onClick={() => unstable_retry()} className="mt-8 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-ink">
              Coba lagi
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
