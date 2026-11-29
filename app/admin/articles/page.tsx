import prisma from "../../../lib/prisma";
import ArticlesManager from "./ArticlesManager";

export const dynamic = "force-dynamic";

export default async function AdminArticlesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: openNew } = await searchParams;
  const articles = await prisma.article.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <ArticlesManager
      openNew={openNew === "1"}
      articles={articles.map((a) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        coverImage: a.coverImage,
        excerpt: a.excerpt,
        content: a.content,
        tag: a.tag,
        isFeatured: a.isFeatured,
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
