import Link from "next/link";
import Image from "next/image";
import Wordmark from "./Wordmark";

type AuthShellProps = {
  title: string;
  accent: string;
  subtitle: string;
  children: React.ReactNode;
};

/** Tata letak bersama halaman masuk & daftar: foto brand di kiri, form di kanan. */
export default function AuthShell({ title, accent, subtitle, children }: AuthShellProps) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-mist text-ink font-sans dark:bg-stone-950 dark:text-white">
      <aside className="relative hidden lg:block overflow-hidden bg-plum-deep">
        <Image
          src="/landing-page/671129876_17900392704423715_6523539329292204971_n..jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-plum-deep via-plum-deep/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 xl:p-16 text-white">
          <p className="eyebrow text-lavender">Cleanova Circle</p>
          <p className="mt-4 max-w-md font-serif italic text-4xl xl:text-5xl leading-[1.08]">
            Restore your sparkle, gently.
          </p>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/75">
            Video panduan, artikel, dan tips perawatan perhiasan dari para kurator berpengalaman.
          </p>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col px-4 py-6 sm:px-10 sm:py-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Cleanova, ke beranda" className="text-[15px] text-plum dark:text-lavender">
            <Wordmark />
          </Link>
          <Link href="/" className="text-sm text-stone-500 hover:text-ink dark:text-stone-400 dark:hover:text-white transition-colors">
            &larr; Beranda
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md animate-rise">
            <h1 className="display text-4xl sm:text-5xl text-ink dark:text-white">
              {title}{" "}
              <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">{accent}</span>
            </h1>
            <p className="mt-4 text-stone-500 dark:text-stone-400 leading-relaxed">{subtitle}</p>
            <div className="mt-10">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
