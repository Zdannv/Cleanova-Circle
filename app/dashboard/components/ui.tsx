import Link from "next/link";
import Image from "next/image";

/** Judul halaman dashboard: sans tebal + aksen serif italic. */
export function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow text-amber-700 dark:text-amber-300">{eyebrow}</p>}
        <h1 className="display mt-3 text-4xl sm:text-5xl text-ink dark:text-white">
          {title}
          {accent && (
            <>
              {" "}
              <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">{accent}</span>
            </>
          )}
        </h1>
        {description && <p className="mt-3 text-stone-500 dark:text-stone-400 leading-relaxed">{description}</p>}
      </div>
      {children}
    </header>
  );
}

/** Judul baris konten + tautan "lihat semua". Kata `accent` ditulis serif italic. */
export function SectionHeader({
  title,
  accent,
  description,
  href,
  linkLabel = "Lihat semua",
}: {
  title: string;
  accent?: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
      <div className="min-w-0">
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink dark:text-white">
          {title}
          {accent && (
            <>
              {" "}
              <span className="font-serif italic font-normal text-plum dark:text-lavender">{accent}</span>
            </>
          )}
        </h2>
        {description && <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="group inline-flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-plum dark:text-lavender">
          {linkLabel}
          <svg className="h-4 w-4 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </Link>
      )}
    </div>
  );
}

/** Baris geser horizontal (mobile) yang tetap rapi di desktop. */
export function Rail({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:-mx-10 md:px-10">
      <div className="flex w-max snap-x snap-mandatory gap-3 sm:gap-4">{children}</div>
    </div>
  );
}

export function EmptyState({
  title,
  text,
  href,
  cta,
}: {
  title: string;
  text: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-stone-300 bg-white/60 px-6 py-16 text-center dark:border-stone-700 dark:bg-stone-900/40">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-lavender-soft text-plum dark:bg-stone-800 dark:text-lavender">
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" />
        </svg>
      </span>
      <h3 className="mt-5 text-lg font-semibold text-ink dark:text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-stone-500 dark:text-stone-400">{text}</p>
      {href && cta && (
        <Link href={href} className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-plum transition-colors dark:bg-white dark:text-ink">
          {cta}
        </Link>
      )}
    </div>
  );
}

export type CardArticle = {
  id: string;
  title: string;
  slug: string;
  coverImage: string;
  excerpt: string;
  tag: string;
  createdAt: Date;
};

export function ArticleCard({ article, large = false, href }: { article: CardArticle; large?: boolean; href?: string }) {
  return (
    <Link href={href ?? `/dashboard/articles/${article.slug}`} className="group block">
      <div className={`relative overflow-hidden rounded-2xl bg-lavender-soft dark:bg-stone-800 ${large ? "aspect-[4/3] sm:aspect-[16/10]" : "aspect-[4/3]"}`}>
        {article.coverImage && (
          <Image
            src={article.coverImage}
            alt={article.title}
            fill
            unoptimized
            sizes={large ? "(max-width: 1024px) 100vw, 60vw" : "(max-width: 640px) 100vw, 33vw"}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-plum backdrop-blur-sm">
          {article.tag}
        </span>
      </div>
      <div className="mt-3">
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {new Date(article.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
        </p>
        <h3 className={`mt-1 font-semibold leading-snug tracking-tight text-ink dark:text-white group-hover:text-plum dark:group-hover:text-lavender transition-colors ${large ? "text-2xl sm:text-3xl" : "text-lg line-clamp-2"}`}>
          {article.title}
        </h3>
        {article.excerpt && (
          <p className={`mt-2 text-sm leading-relaxed text-stone-500 dark:text-stone-400 ${large ? "line-clamp-3" : "line-clamp-2"}`}>{article.excerpt}</p>
        )}
      </div>
    </Link>
  );
}
