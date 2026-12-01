import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { stripMarkdown } from "../../../lib/utils";
import { ArticleCard, EmptyState, PageHeader } from "../components/ui";

export const metadata: Metadata = { title: "Artikel · Cleanova Circle", robots: { index: false } };

export default async function ArticlesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const rows = await prisma.article.findMany({ orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }] });
  const articles = rows.map((a) => ({ ...a, excerpt: a.excerpt?.trim() || `${stripMarkdown(a.content).slice(0, 160)}…` }));
  const [lead, ...rest] = articles;

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <PageHeader eyebrow="Bacaan" title="Artikel" accent="& tips." description="Panduan, fakta menarik, dan studi kasus untuk menjaga kilau koleksi perhiasanmu." />

      {!lead ? (
        <EmptyState title="Belum ada artikel" text="Admin sedang menyiapkan bacaan menarik. Kembali lagi nanti, ya." />
      ) : (
        <>
          <div className="grid gap-8 lg:grid-cols-5 lg:items-center lg:gap-10">
            <div className="lg:col-span-3">
              <ArticleCard article={lead} large />
            </div>
            {rest.length > 0 && (
              <ul className="space-y-6 lg:col-span-2">
                {rest.slice(0, 3).map((a) => (
                  <li key={a.id} className="border-b border-stone-200/80 pb-6 last:border-0 dark:border-stone-800">
                    <Link href={`/dashboard/articles/${a.slug}`} className="group block">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">{a.tag}</p>
                      <h3 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight group-hover:text-plum dark:group-hover:text-lavender">{a.title}</h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-stone-500 dark:text-stone-400">{a.excerpt}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {rest.length > 3 && (
            <section className="border-t border-stone-200/80 pt-10 dark:border-stone-800">
              <h2 className="mb-6 text-xl font-semibold tracking-tight">Semua artikel</h2>
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {rest.slice(3).map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
