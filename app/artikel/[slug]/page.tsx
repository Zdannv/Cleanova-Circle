import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import PublicShell from "../../../components/PublicShell";
import MarkdownContent from "../../dashboard/articles/MarkdownContent";
import { ArticleCard } from "../../dashboard/components/ui";
import { stripMarkdown } from "../../../lib/utils";
import { siteUrl } from "../../../lib/sign";
import { articleImages, articleOutline } from "../../../lib/article-media";

async function getArticle(slug: string) {
  return prisma.article.findUnique({ where: { slug } });
}

const absolute = (src: string) => (src.startsWith("http") ? src : `${siteUrl()}${src.startsWith("/") ? "" : "/"}${src}`);
const describe = (a: { excerpt: string | null; content: string }) => (a.excerpt?.trim() || stripMarkdown(a.content)).slice(0, 155);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return { title: "Artikel tidak ditemukan · Cleanova", robots: { index: false } };
  const description = describe(a);
  const images = a.coverImage ? [{ url: absolute(a.coverImage), alt: a.title }] : undefined;
  return {
    title: `${a.title} · Cleanova`,
    description,
    alternates: { canonical: `/artikel/${a.slug}` },
    authors: [{ name: "Tim Cleanova" }],
    openGraph: {
      type: "article",
      url: `/artikel/${a.slug}`,
      siteName: "Cleanova",
      locale: "id_ID",
      title: a.title,
      description,
      images,
      publishedTime: a.createdAt.toISOString(),
      section: a.tag,
      tags: [a.tag, "perawatan perhiasan", "tips perhiasan"],
    },
    twitter: { card: "summary_large_image", title: a.title, description, images: images?.map((i) => i.url) },
  };
}

/** Potong isi artikel per baris: tampilkan ±35% kata pertama (min. 1, maks. 10 baris) sebagai pratinjau. */
function previewOf(content: string) {
  const lines = content.split(/\n/);
  const nonEmpty = lines.filter((l) => l.trim()).length;
  const totalWords = stripMarkdown(content).split(/\s+/).filter(Boolean).length;
  const out: string[] = [];
  let words = 0;
  let shown = 0;
  for (const line of lines) {
    if (line.trim()) {
      if (shown >= 10 || (shown >= 1 && words >= totalWords * 0.35)) break;
      shown++;
      words += stripMarkdown(line).split(/\s+/).filter(Boolean).length;
    }
    out.push(line);
  }
  return { preview: out.join("\n").trim(), truncated: shown < nonEmpty };
}

export default async function PublicArticlePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ pratinjau?: string }> }) {
  const [{ slug }, { pratinjau }] = await Promise.all([params, searchParams]);
  const session = await getServerSession(authOptions);
  // Member langsung ke versi lengkap; ?pratinjau=1 untuk melihat tampilan publik (mis. admin).
  if (session?.user && pratinjau !== "1") redirect(`/dashboard/articles/${slug}`);

  const article = await getArticle(slug);
  if (!article) notFound();

  const related = (
    await prisma.article.findMany({ where: { id: { not: article.id } }, orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }], take: 3 })
  ).map((a) => ({ ...a, excerpt: a.excerpt?.trim() || `${stripMarkdown(a.content).slice(0, 120)}…` }));

  const { preview, truncated } = previewOf(article.content);
  const wordCount = stripMarkdown(article.content).split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(wordCount / 200));
  const outline = articleOutline(article.content).filter((h) => h.depth === 2);
  const next = `/dashboard/articles/${article.slug}`;
  const base = siteUrl();
  const url = `${base}/artikel/${article.slug}`;
  const images = [article.coverImage, ...articleImages(article.content)].filter(Boolean).map(absolute);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#artikel`,
        mainEntityOfPage: url,
        headline: article.title.slice(0, 110),
        description: describe(article),
        image: images.length ? images : undefined,
        datePublished: article.createdAt.toISOString(),
        inLanguage: "id-ID",
        articleSection: article.tag,
        wordCount,
        author: { "@type": "Organization", name: "Tim Cleanova", url: base },
        publisher: { "@type": "Organization", name: "Cleanova", url: base },
        isAccessibleForFree: !truncated,
        ...(truncated ? { hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: ".paywalled" } } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Cleanova", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Artikel", item: `${base}/artikel` },
          { "@type": "ListItem", position: 3, name: article.title, item: url },
        ],
      },
    ],
  };

  return (
    <PublicShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-stone-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-ink">Cleanova</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/artikel" className="hover:text-ink">Artikel</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="line-clamp-1 max-w-[16rem] text-ink" aria-current="page">{article.title}</li>
          </ol>
        </nav>

        <header className="mx-auto max-w-3xl text-center">
          <p className="inline-flex rounded-full bg-lavender-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-plum">{article.tag}</p>
          <h1 className="display mt-5 text-balance text-4xl sm:text-5xl lg:text-[3.4rem]">{article.title}</h1>
          {article.excerpt?.trim() && <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-stone-600">{article.excerpt}</p>}
          <p className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-stone-500">
            <span className="font-semibold text-ink">Tim Cleanova</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.createdAt.toISOString()}>{article.createdAt.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</time>
            <span aria-hidden="true">·</span>
            <span>{minutes} menit baca</span>
          </p>
        </header>

        {article.coverImage && (
          <div className="relative mt-10 aspect-[16/10] overflow-hidden rounded-[1.75rem] bg-lavender-soft shadow-[0_40px_60px_-40px_rgba(42,23,72,0.6)] sm:aspect-[21/9]">
            <Image src={article.coverImage} alt={article.title} fill unoptimized priority sizes="100vw" className="object-cover" />
          </div>
        )}

        <div className="mx-auto mt-12 max-w-3xl">
          {outline.length > 1 && (
            <section aria-labelledby="dibahas" className="mb-10 rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6">
              <h2 id="dibahas" className="text-xs font-semibold uppercase tracking-[0.18em] text-plum">Yang dibahas di artikel ini</h2>
              <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                {outline.map((h, i) => (
                  <li key={h.id} className="flex gap-3 text-sm leading-snug text-ink">
                    <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full bg-lavender-soft text-[11px] font-bold text-plum">{i + 1}</span>
                    {h.text}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="relative">
            <MarkdownContent content={preview} wide />
            {truncated && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-mist to-transparent" />}
          </div>
        </div>

        {truncated && (
          <aside className="paywalled relative mx-auto mt-6 max-w-3xl overflow-hidden rounded-[2rem] bg-plum-deep p-7 text-white sm:p-10">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#d6a034]/25 blur-3xl" />
            <p className="relative eyebrow text-lavender">Gratis untuk member</p>
            <h2 className="relative display mt-3 text-3xl sm:text-4xl">
              Lanjutkan membaca di <span className="font-serif font-normal italic text-lavender">Cleanova Circle.</span>
            </h2>
            <ul className="relative mt-5 grid gap-2 text-sm text-white/80 sm:grid-cols-2">
              {["Artikel & video panduan lengkap", "Cek Kilau: tips sesuai kondisi barangmu", "Lemari Perhiasan + pengingat rawat", "Promo khusus member di toko"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <svg className="h-4 w-4 flex-shrink-0 text-lavender" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.6} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                  {t}
                </li>
              ))}
            </ul>
            <div className="relative mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={`/register?callbackUrl=${encodeURIComponent(next)}`} className="inline-flex items-center justify-center rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-ink hover:bg-lavender">
                Daftar gratis &amp; baca sampai habis
              </Link>
              <Link href={`/login?callbackUrl=${encodeURIComponent(next)}`} className="inline-flex items-center justify-center rounded-full border border-white/35 px-7 py-3.5 text-sm font-semibold hover:border-white">
                Sudah punya akun? Masuk
              </Link>
            </div>
          </aside>
        )}

        {related.length > 0 && (
          <section aria-labelledby="bacaan-lain" className="mt-20 border-t border-stone-200/80 pt-12">
            <div className="flex items-end justify-between gap-4">
              <h2 id="bacaan-lain" className="text-2xl font-semibold tracking-tight">
                Bacaan <span className="font-serif font-normal italic text-plum">lainnya</span>
              </h2>
              <Link href="/artikel" className="text-sm font-semibold text-plum hover:underline">Semua artikel →</Link>
            </div>
            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((a) => (
                <ArticleCard key={a.id} article={a} href={`/artikel/${a.slug}`} />
              ))}
            </div>
          </section>
        )}
      </article>
    </PublicShell>
  );
}
