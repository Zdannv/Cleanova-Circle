import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import prisma from "../../lib/prisma";
import PublicShell from "../../components/PublicShell";
import ArticleMagazine from "../dashboard/articles/ArticleMagazine";
import { stripMarkdown } from "../../lib/utils";
import { siteUrl } from "../../lib/sign";

export const metadata: Metadata = {
  title: "Artikel perawatan perhiasan · Cleanova",
  description: "Tips merawat perak, emas, berlian, mutiara, dan jam tangan dari tim Cleanova — gratis untuk dibaca di Cleanova Circle.",
  alternates: { canonical: "/artikel" },
  openGraph: {
    type: "website",
    url: "/artikel",
    siteName: "Cleanova",
    locale: "id_ID",
    title: "Artikel perawatan perhiasan · Cleanova",
    description: "Tips merawat perak, emas, berlian, mutiara, dan jam tangan dari tim Cleanova.",
  },
};

export default async function PublicArticlesPage({ searchParams }: { searchParams: Promise<{ topik?: string }> }) {
  const [{ topik }, rows, session] = await Promise.all([
    searchParams,
    prisma.article.findMany({ orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }] }),
    getServerSession(authOptions),
  ]);
  const tags = Array.from(new Set(rows.map((a) => a.tag).filter(Boolean)));
  const activeTag = topik && tags.includes(topik) ? topik : undefined;
  const articles = rows
    .filter((a) => !activeTag || a.tag === activeTag)
    .map((a) => {
      const plain = stripMarkdown(a.content);
      return { ...a, excerpt: a.excerpt?.trim() || `${plain.slice(0, 140)}…`, minutes: Math.max(1, Math.round(plain.split(/\s+/).length / 200)) };
    });

  const base = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Artikel perawatan perhiasan",
    url: `${base}/artikel`,
    inLanguage: "id-ID",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: articles.slice(0, 30).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${base}/artikel/${a.slug}`, name: a.title })),
    },
  };

  return (
    <PublicShell isMember={!!session?.user}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:px-10">
        <ArticleMagazine
          articles={articles}
          base="/artikel"
          tags={tags}
          activeTag={activeTag}
          heading={
            <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
              <h1 className="display text-4xl sm:text-6xl lg:col-span-7">
                Rawat koleksimu <span className="font-serif font-normal italic tracking-tight text-plum">dengan benar.</span>
              </h1>
              <p className="text-lg leading-relaxed text-stone-600 lg:col-span-5">
                Tips dan trik merawat perhiasan dari tim Cleanova: perak yang menghitam, emas yang kusam, sampai mutiara yang butuh perlakuan khusus.
              </p>
            </div>
          }
        />
      </div>
    </PublicShell>
  );
}
