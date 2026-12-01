import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import prisma from "../../lib/prisma";
import PublicShell from "../../components/PublicShell";
import { ArticleCard } from "../dashboard/components/ui";
import { stripMarkdown } from "../../lib/utils";

export const metadata: Metadata = {
  title: "Artikel perawatan perhiasan · Cleanova",
  description: "Tips merawat perak, emas, berlian, mutiara, dan jam tangan dari tim Cleanova — gratis untuk dibaca di Cleanova Circle.",
  alternates: { canonical: "/artikel" },
};


export default async function PublicArticlesPage() {
  const [articles, session] = await Promise.all([
    prisma.article.findMany({ orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }] }),
    getServerSession(authOptions),
  ]);
  const cards = articles.map((a) => ({ ...a, excerpt: a.excerpt?.trim() || `${stripMarkdown(a.content).slice(0, 140)}…` }));
  const [lead, ...rest] = cards;

  return (
    <PublicShell isMember={!!session?.user}>
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:px-10">
        <p className="eyebrow text-plum dark:text-lavender">Bacaan Cleanova</p>
        <h1 className="display mt-4 max-w-3xl text-4xl sm:text-6xl">
          Rawat koleksimu <span className="font-serif font-normal italic tracking-tight text-plum dark:text-lavender">dengan benar.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-stone-600 dark:text-stone-300">
          Panduan singkat dari tim Cleanova — dari perak yang menghitam sampai mutiara yang butuh perlakuan khusus.
        </p>

        {!lead ? (
          <p className="mt-16 text-stone-500">Artikel segera hadir.</p>
        ) : (
          <>
            <div className="mt-12 grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <ArticleCard article={lead} large href={`/artikel/${lead.slug}`} />
              </div>
              <div className="grid gap-8 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                {rest.slice(0, 2).map((a) => (
                  <ArticleCard key={a.id} article={a} href={`/artikel/${a.slug}`} />
                ))}
              </div>
            </div>
            {rest.length > 2 && (
              <div className="mt-14 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {rest.slice(2).map((a) => (
                  <ArticleCard key={a.id} article={a} href={`/artikel/${a.slug}`} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </PublicShell>
  );
}
