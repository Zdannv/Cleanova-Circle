"use client";

import Link from "next/link";
import Wordmark from "../../components/Wordmark";
import { usePathname } from "next/navigation";
import { useCart } from "./CartContext";

export default function ShopShell({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) {
  const { totalQty } = useCart();
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-mist text-ink dark:bg-stone-950 dark:text-stone-50 font-sans flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-mist/85 dark:bg-stone-950/85 backdrop-blur-xl border-b border-stone-200/80 dark:border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link href="/" aria-label="Cleanova, ke beranda" className="text-[15px] text-plum dark:text-lavender">
              <Wordmark />
            </Link>
            <span className="hidden sm:block h-5 w-px bg-stone-300 dark:bg-stone-700" aria-hidden="true" />
            <Link href="/shop" className="hidden sm:block font-serif italic text-lg text-stone-600 hover:text-ink dark:text-stone-300 dark:hover:text-white">
              Shop
            </Link>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/shop"
              className={`text-sm font-medium px-3 py-2 rounded-full transition-colors ${
                pathname === "/shop" || (pathname.startsWith("/shop/") && pathname !== "/shop/cart" && !pathname.startsWith("/shop/pesanan"))
                  ? "text-ink bg-stone-200/70 dark:text-white dark:bg-stone-800"
                  : "text-stone-600 hover:text-stone-900 dark:text-stone-400"
              }`}
            >
              Produk
            </Link>
            <Link
              href="/shop/pesanan"
              className={`text-sm font-medium px-3 py-2 rounded-full transition-colors ${
                pathname.startsWith("/shop/pesanan") ? "text-ink bg-stone-200/70 dark:text-white dark:bg-stone-800" : "text-stone-600 hover:text-stone-900 dark:text-stone-400"
              }`}
            >
              Pesanan
            </Link>
            <Link href="/dashboard" className="hidden sm:inline-flex text-sm font-medium px-3 py-2 rounded-full text-stone-600 hover:text-stone-900 dark:text-stone-400 transition-colors">
              Circle
            </Link>
            <Link
              href="/shop/cart"
              aria-label={totalQty > 0 ? `Keranjang, ${totalQty} barang` : "Keranjang"}
              className={`relative inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                pathname === "/shop/cart"
                  ? "bg-plum text-white dark:bg-lavender dark:text-ink"
                  : "bg-ink hover:bg-plum text-white dark:bg-white dark:text-ink dark:hover:bg-lavender"
              }`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
              </svg>
              <span className="hidden sm:inline">Keranjang</span>
              {totalQty > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-lavender text-plum-deep ring-2 ring-mist text-[10px] font-bold flex items-center justify-center shadow-md">
                  {totalQty}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {footer}
    </div>
  );
}
