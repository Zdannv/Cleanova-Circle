import Link from "next/link";
import Wordmark from "./Wordmark";
import SiteFooter from "./SiteFooter";

const POLICIES = [
  { href: "/kebijakan/pengembalian", label: "Pengembalian & refund" },
  { href: "/kebijakan/syarat", label: "Syarat & ketentuan" },
  { href: "/kebijakan/privasi", label: "Kebijakan privasi" },
  { href: "/kontak", label: "Kontak" },
];

/** Kerangka halaman informasi (kebijakan, kontak): header ringkas, isi, footer. */
export default function InfoShell({
  eyebrow,
  title,
  accent,
  intro,
  updated,
  current,
  children,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  intro: string;
  updated?: string;
  current: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-mist font-sans text-ink dark:bg-stone-950 dark:text-stone-50">
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-mist/85 backdrop-blur-xl dark:border-stone-800 dark:bg-stone-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <Link href="/" aria-label="Cleanova, ke beranda" className="text-[15px] text-plum dark:text-lavender">
            <Wordmark />
          </Link>
          <nav className="flex items-center gap-1 text-sm font-medium">
            <Link href="/shop" className="rounded-full px-3 py-2 text-stone-600 hover:text-ink dark:text-stone-300 dark:hover:text-white">Toko</Link>
            <Link href="/dashboard" className="rounded-full bg-ink px-4 py-2 font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">Circle</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="eyebrow text-plum dark:text-lavender">{eyebrow}</p>
            <h1 className="display mt-4 text-4xl sm:text-6xl">
              {title} <span className="font-serif font-normal italic tracking-tight text-plum dark:text-lavender">{accent}</span>
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-stone-600 dark:text-stone-300">{intro}</p>
            {updated && <p className="mt-3 text-sm text-stone-400">Terakhir diperbarui {updated}</p>}
            <div className="info-prose mt-12">{children}</div>
          </div>

          <aside className="lg:col-span-4">
            <nav aria-label="Informasi" className="rounded-3xl border border-stone-200/80 bg-white p-3 lg:sticky lg:top-24 dark:border-stone-800 dark:bg-stone-900">
              {POLICIES.map((p) => (
                <Link
                  key={p.href}
                  href={p.href}
                  aria-current={p.href === current ? "page" : undefined}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                    p.href === current ? "bg-lavender-soft text-plum dark:bg-stone-800 dark:text-lavender" : "text-stone-600 hover:bg-stone-50 hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800"
                  }`}
                >
                  {p.label}
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
