import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../api/auth/[...nextauth]/route";
import prisma from "../../../../lib/prisma";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import ShareActions from "./ShareActions";
import MarkdownContent from "../MarkdownContent";
import { ArticleCard } from "../../components/ui";
import { stripMarkdown } from "../../../../lib/utils";
import { articleOutline } from "../../../../lib/article-media";
import ReadingProgress from "./ReadingProgress";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const row = await prisma.article.findUnique({ where: { slug }, select: { title: true } });
  return { title: `${row?.title ?? "Artikel"} · Cleanova Circle`, robots: { index: false } };
}

export default async function ArticleReaderPage({ params }: { params: Promise<{ slug: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });
  if (!article) notFound();

  const related = (
    await prisma.article.findMany({ where: { id: { not: article.id } }, orderBy: { createdAt: "desc" }, take: 3 })
  ).map((a) => ({ ...a, excerpt: a.excerpt?.trim() || `${stripMarkdown(a.content).slice(0, 120)}…` }));

  const words = stripMarkdown(article.content).split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  const toc = articleOutline(article.content).filter((h) => h.depth === 2);
  const hasToc = toc.length > 1;

  return (
    <div className="mx-auto max-w-6xl pb-12">
      <Link href="/dashboard/articles" className="group mb-6 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-ink">
        <svg className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" /></svg>
        Semua artikel
      </Link>

      <ReadingProgress targetId="isi-artikel" />
      <article>
        <header className="mx-auto max-w-3xl text-center">
          <p className="inline-flex rounded-full bg-lavender-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-plum">{article.tag}</p>
          <h1 className="display mt-4 text-4xl sm:text-5xl text-balance text-ink">{article.title}</h1>
          <p className="mt-5 text-sm text-stone-500">
            Cleanova Team · {new Date(article.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} · {minutes} menit baca
          </p>
        </header>

        {article.coverImage && (
          <div className="relative mt-10 aspect-[16/10] overflow-hidden rounded-[1.75rem] bg-lavender-soft sm:aspect-[21/9]">
            <Image src={article.coverImage} alt={article.title} fill unoptimized priority sizes="100vw" className="object-cover" />
          </div>
        )}

        <div className={`mt-12 ${hasToc ? "xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-10" : ""}`}>
          <div id="isi-artikel" className="mx-auto w-full max-w-3xl">
          {hasToc && (
            <details className="mb-8 rounded-2xl border border-stone-200/80 bg-white p-4 xl:hidden">
              <summary className="cursor-pointer text-sm font-semibold text-plum">Daftar isi</summary>
              <ol className="mt-3 space-y-2 text-sm">
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-stone-600 hover:text-plum">{h.text}</a>
                  </li>
                ))}
              </ol>
            </details>
          )}
          <MarkdownContent content={article.content} wide />

          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200/80 pt-8">
            <p className="font-serif text-lg italic text-stone-500">Terima kasih sudah membaca.</p>
            <ShareActions title={article.title} slug={article.slug} />
          </div>
          </div>

          {hasToc && (
            <nav aria-label="Daftar isi" className="hidden xl:block">
              <div className="sticky top-6 rounded-2xl border border-stone-200/80 bg-white p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-plum">Di artikel ini</p>
                <ol className="mt-3 space-y-2.5 border-l-2 border-lavender-soft text-sm">
                  {toc.map((h) => (
                    <li key={h.id} className="-ml-[2px] border-l-2 border-transparent pl-3 hover:border-plum">
                      <a href={`#${h.id}`} className="block leading-snug text-stone-600 hover:text-plum">{h.text}</a>
                    </li>
                  ))}
                </ol>
              </div>
            </nav>
          )}
        </div>
      </article>

      {related.length > 0 && (
        <section className="mt-16 border-t border-stone-200/80 pt-12">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight">Bacaan lainnya</h2>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
