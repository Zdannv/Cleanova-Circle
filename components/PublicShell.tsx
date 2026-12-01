import Link from "next/link";
import Wordmark from "./Wordmark";
import SiteFooter from "./SiteFooter";

/** Kerangka halaman publik (artikel): header ringkas + footer bersama. */
export default function PublicShell({ children, isMember = false }: { children: React.ReactNode; isMember?: boolean }) {
  return (
    <div className="min-h-screen bg-mist font-sans text-ink dark:bg-stone-950 dark:text-stone-50">
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-mist/85 backdrop-blur-xl dark:border-stone-800 dark:bg-stone-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <Link href="/" aria-label="Cleanova, ke beranda" className="text-[15px] text-plum dark:text-lavender">
            <Wordmark />
          </Link>
          <nav className="flex items-center gap-1 text-sm font-medium">
            <Link href="/artikel" className="rounded-full px-3 py-2 text-stone-600 hover:text-ink dark:text-stone-300 dark:hover:text-white">Artikel</Link>
            <Link href="/shop" className="hidden rounded-full px-3 py-2 text-stone-600 hover:text-ink sm:inline-flex dark:text-stone-300 dark:hover:text-white">Toko</Link>
            <Link href={isMember ? "/dashboard" : "/register"} className="rounded-full bg-ink px-4 py-2 font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">
              {isMember ? "Buka Circle" : "Daftar gratis"}
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
