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

  return (
    <div className="mx-auto max-w-6xl pb-12">
      <Link href="/dashboard/articles" className="group mb-6 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-ink dark:text-stone-400 dark:hover:text-white">
        <svg className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" /></svg>
        Semua artikel
      </Link>

      <article>
        <header className="mx-auto max-w-3xl text-center">
          <p className="eyebrow text-amber-700 dark:text-amber-300">{article.tag}</p>
          <h1 className="display mt-4 text-4xl sm:text-5xl text-balance text-ink dark:text-white">{article.title}</h1>
          <p className="mt-5 text-sm text-stone-500 dark:text-stone-400">
            Cleanova Team · {new Date(article.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} · {minutes} menit baca
          </p>
        </header>

        {article.coverImage && (
          <div className="relative mt-10 aspect-[16/10] overflow-hidden rounded-[1.75rem] bg-lavender-soft sm:aspect-[21/9] dark:bg-stone-800">
            <Image src={article.coverImage} alt={article.title} fill unoptimized priority sizes="100vw" className="object-cover" />
          </div>
        )}

        <div className="mx-auto mt-12 max-w-3xl">
          <MarkdownContent content={article.content} />

          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200/80 pt-8 dark:border-stone-800">
            <p className="font-serif text-lg italic text-stone-500 dark:text-stone-400">Terima kasih sudah membaca.</p>
            <ShareActions title={article.title} slug={article.slug} />
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="mt-16 border-t border-stone-200/80 pt-12 dark:border-stone-800">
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
