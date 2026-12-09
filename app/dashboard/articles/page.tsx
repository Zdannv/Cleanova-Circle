import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { redirect } from "next/navigation";
import { stripMarkdown } from "../../../lib/utils";
import { EmptyState } from "../components/ui";
import ArticleMagazine from "./ArticleMagazine";

export const metadata: Metadata = { title: "Artikel · Cleanova Circle", robots: { index: false } };

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ topik?: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const [{ topik }, rows] = await Promise.all([searchParams, prisma.article.findMany({ orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }] })]);
  const tags = Array.from(new Set(rows.map((a) => a.tag).filter(Boolean)));
  const activeTag = topik && tags.includes(topik) ? topik : undefined;
  const articles = rows
    .filter((a) => !activeTag || a.tag === activeTag)
    .map((a) => {
      const plain = stripMarkdown(a.content);
      return { ...a, excerpt: a.excerpt?.trim() || `${plain.slice(0, 160)}…`, minutes: Math.max(1, Math.round(plain.split(/\s+/).length / 200)) };
    });

  if (rows.length === 0) {
    return (
      <div className="mx-auto max-w-6xl">
        <EmptyState title="Belum ada artikel" text="Admin sedang menyiapkan bacaan menarik. Kembali lagi nanti, ya." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl pb-6">
      <ArticleMagazine
        articles={articles}
        base="/dashboard/articles"
        tags={tags}
        activeTag={activeTag}
        heading={
          <div className="grid gap-3 lg:grid-cols-12 lg:items-end">
            <h1 className="display text-4xl text-ink sm:text-5xl lg:col-span-7">
              Artikel <span className="font-serif font-normal italic tracking-tight text-plum">& tips.</span>
            </h1>
            <p className="leading-relaxed text-stone-500 lg:col-span-5">Panduan, fakta menarik, dan studi kasus untuk menjaga kilau koleksi perhiasanmu.</p>
          </div>
        }
      />
    </div>
  );
}
