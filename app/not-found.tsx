import type { Metadata } from "next";
import Link from "next/link";
import Wordmark from "../components/Wordmark";

export const metadata: Metadata = { title: "Halaman tidak ditemukan · Cleanova", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-plum-deep px-4 py-16 font-sans text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-lavender/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-[460px] w-[460px] rounded-full bg-amber-500/25 blur-3xl" />
      <div className="relative w-full max-w-xl text-center animate-rise">
        <Link href="/" aria-label="Cleanova, ke beranda" className="inline-block text-lavender">
          <Wordmark className="text-base" />
        </Link>
        <p className="display mt-12 text-[28vw] leading-none text-white/10 sm:text-[11rem]" aria-hidden="true">404</p>
        <h1 className="display -mt-6 text-4xl sm:-mt-10 sm:text-5xl">
          Kilaunya <span className="font-serif font-normal italic text-lavender">hilang.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md leading-relaxed text-white/70">
          Halaman yang kamu cari tidak ada atau sudah dipindahkan. Yuk kembali ke tempat yang berkilau.
        </p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-ink hover:bg-lavender">Ke beranda</Link>
          <Link href="/shop" className="rounded-full border border-white/35 px-7 py-3.5 text-sm font-semibold hover:border-white">Lihat produk</Link>
          <Link href="/dashboard" className="rounded-full border border-white/35 px-7 py-3.5 text-sm font-semibold hover:border-white">Cleanova Circle</Link>
        </div>
      </div>
    </main>
  );
}
