import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import PublicShell from "../../../components/PublicShell";
import MarkdownContent from "../../dashboard/articles/MarkdownContent";
import { stripMarkdown } from "../../../lib/utils";
import { siteUrl } from "../../../lib/sign";


async function getArticle(slug: string) {
  return prisma.article.findUnique({ where: { slug } });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return { title: "Artikel tidak ditemukan · Cleanova" };
  const description = (a.excerpt?.trim() || stripMarkdown(a.content)).slice(0, 155);
  return {
    title: `${a.title} · Cleanova`,
    description,
    alternates: { canonical: `/artikel/${a.slug}` },
    openGraph: { type: "article", title: a.title, description, images: a.coverImage ? [a.coverImage] : undefined, publishedTime: a.createdAt.toISOString() },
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

  const { preview, truncated } = previewOf(article.content);
  const minutes = Math.max(1, Math.round(stripMarkdown(article.content).split(/\s+/).length / 200));
  const next = `/dashboard/articles/${article.slug}`;
  const base = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    image: article.coverImage ? [article.coverImage.startsWith("http") ? article.coverImage : `${base}${article.coverImage}`] : undefined,
    datePublished: article.createdAt.toISOString(),
    author: { "@type": "Organization", name: "Cleanova" },
    publisher: { "@type": "Organization", name: "Cleanova" },
    isAccessibleForFree: false,
    hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: ".paywalled" },
  };

  return (
    <PublicShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-10">
        <Link href="/artikel" className="group mb-6 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-ink dark:text-stone-400 dark:hover:text-white">
          <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">←</span> Semua artikel
        </Link>
        <header className="mx-auto max-w-3xl text-center">
          <p className="eyebrow text-plum dark:text-lavender">{article.tag}</p>
          <h1 className="display mt-4 text-balance text-4xl sm:text-5xl">{article.title}</h1>
          <p className="mt-5 text-sm text-stone-500 dark:text-stone-400">
            Cleanova Team · {article.createdAt.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} · {minutes} menit baca
          </p>
        </header>

        {article.coverImage && (
          <div className="relative mt-10 aspect-[16/10] overflow-hidden rounded-[1.75rem] bg-lavender-soft sm:aspect-[21/9] dark:bg-stone-800">
            <Image src={article.coverImage} alt={article.title} fill unoptimized priority sizes="100vw" className="object-cover" />
          </div>
        )}

        <div className="relative mx-auto mt-12 max-w-3xl">
          <MarkdownContent content={preview} />
          {truncated && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-mist to-transparent dark:from-stone-950" />}
        </div>

        <aside className="paywalled mx-auto mt-6 max-w-3xl overflow-hidden rounded-[2rem] bg-plum-deep p-7 text-white sm:p-10">
          <p className="eyebrow text-lavender">Gratis untuk member</p>
          <h2 className="display mt-3 text-3xl sm:text-4xl">
            Lanjutkan membaca di <span className="font-serif font-normal italic text-lavender">Cleanova Circle.</span>
          </h2>
          <ul className="mt-5 grid gap-2 text-sm text-white/80 sm:grid-cols-2">
            {["Artikel & video panduan lengkap", "Cek Kilau: tips sesuai kondisi barangmu", "Lemari Perhiasan + pengingat rawat", "Promo khusus member di toko"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <svg className="h-4 w-4 flex-shrink-0 text-lavender" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.6} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={`/register?callbackUrl=${encodeURIComponent(next)}`} className="inline-flex items-center justify-center rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-ink hover:bg-lavender">
              Daftar gratis &amp; baca sampai habis
            </Link>
            <Link href={`/login?callbackUrl=${encodeURIComponent(next)}`} className="inline-flex items-center justify-center rounded-full border border-white/35 px-7 py-3.5 text-sm font-semibold hover:border-white">
              Sudah punya akun? Masuk
            </Link>
          </div>
        </aside>
      </article>
    </PublicShell>
  );
}
