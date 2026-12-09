import Image from "next/image";
import Link from "next/link";
import { ArticleCard, type CardArticle } from "../components/ui";

export type MagazineArticle = CardArticle & { minutes: number };

/**
 * Daftar artikel bergaya majalah "Kilau": cerita sampul, daftar terbaru bernomor,
 * saringan topik, lalu kisi artikel. Dipakai halaman publik (/artikel) dan member.
 */
export default function ArticleMagazine({
  articles,
  base,
  tags,
  activeTag,
  heading,
}: {
  articles: MagazineArticle[];
  /** Awalan tautan artikel: "/artikel" atau "/dashboard/articles". */
  base: string;
  tags: string[];
  activeTag?: string;
  heading: React.ReactNode;
}) {
  const href = (slug: string) => `${base}/${slug}`;
  const tagHref = (tag?: string) => (tag ? `${base}?topik=${encodeURIComponent(tag)}` : base);
  const [lead, ...rest] = articles;
  const side = rest.slice(0, 4);
  const grid = rest.slice(4);
  const now = new Date();
  const edition = now.toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

  return (
    <div>
      {/* Masthead */}
      <div className="flex items-center justify-between gap-3 border-y-2 border-ink py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink sm:text-[11px]">
        <span>Kilau · Bacaan Cleanova</span>
        <span className="hidden sm:inline">Edisi {edition}</span>
        <span>{articles.length} artikel</span>
      </div>
      <div className="mt-6 sm:mt-8">{heading}</div>

      {tags.length > 1 && (
        <nav aria-label="Topik" className="-mx-4 mt-7 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
          <ul className="flex w-max gap-2 md:w-auto md:flex-wrap">
            {[undefined, ...tags].map((t) => {
              const active = (t ?? "") === (activeTag ?? "");
              return (
                <li key={t ?? "semua"}>
                  <Link
                    href={tagHref(t)}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      active ? "bg-plum text-white" : "border border-stone-200 bg-white text-stone-700 hover:border-plum/40"
                    }`}
                  >
                    {t ?? "Semua topik"}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {!lead ? (
        <p className="mt-14 text-stone-500">{activeTag ? "Belum ada artikel di topik ini." : "Artikel segera hadir."}</p>
      ) : (
        <>
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Cerita sampul */}
            <Link href={href(lead.slug)} className="group relative block overflow-hidden rounded-[1.75rem] bg-plum-deep lg:col-span-8">
              <div className="relative aspect-[4/5] sm:aspect-[16/11]">
                {lead.coverImage && (
                  <Image src={lead.coverImage} alt="" fill unoptimized priority sizes="(max-width: 1024px) 100vw, 66vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                )}
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#120824]/95 via-[#120824]/35 to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-8">
                <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]">
                  <span className="rounded-full bg-[#e9cf8f] px-2.5 py-1 text-[#3b2a10]">Cerita sampul</span>
                  <span className="text-white/75">{lead.tag}</span>
                </p>
                <h2 className="mt-3 max-w-2xl text-balance font-serif text-3xl leading-[1.1] sm:text-[2.6rem]">{lead.title}</h2>
                {lead.excerpt && <p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">{lead.excerpt}</p>}
                <p className="mt-4 text-xs text-white/60">
                  {lead.minutes} menit baca · <span className="font-semibold text-white group-hover:underline">Baca sekarang →</span>
                </p>
              </div>
            </Link>

            {/* Terbaru */}
            {side.length > 0 && (
              <aside aria-labelledby="terbaru" className="lg:col-span-4">
                <h2 id="terbaru" className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-plum">
                  Terbaru <span aria-hidden="true" className="h-px flex-1 bg-stone-200" />
                </h2>
                <ol className="mt-2">
                  {side.map((a, i) => (
                    <li key={a.id} className="border-b border-stone-200/80 last:border-0">
                      <Link href={href(a.slug)} className="group flex gap-4 py-4">
                        <span className="font-serif text-3xl leading-none text-lavender transition-colors group-hover:text-plum">{String(i + 1).padStart(2, "0")}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-700">{a.tag}</span>
                          <span className="mt-1 block font-semibold leading-snug tracking-tight text-ink group-hover:text-plum">{a.title}</span>
                          <span className="mt-1 block text-xs text-stone-500">{a.minutes} menit baca</span>
                        </span>
                        {a.coverImage && (
                          <span className="relative hidden h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-lavender-soft sm:block lg:hidden xl:block">
                            <Image src={a.coverImage} alt="" fill unoptimized sizes="64px" className="object-cover" />
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ol>
              </aside>
            )}
          </div>

          {grid.length > 0 && (
            <section aria-labelledby="semua-artikel" className="mt-14 border-t-2 border-ink pt-8">
              <h2 id="semua-artikel" className="text-2xl font-semibold tracking-tight">
                Semua <span className="font-serif font-normal italic text-plum">bacaan</span>
              </h2>
              <div className="mt-7 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {grid.map((a) => (
                  <ArticleCard key={a.id} article={a} href={href(a.slug)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
