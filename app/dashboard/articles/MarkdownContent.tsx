"use client";

import type { ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Element, ElementContent, Root } from "hast";
import { headingSlug, isSafeMediaSrc, mediaKind, youTubeId } from "../../../lib/article-media";
import styles from "./MarkdownContent.module.css";

/** Teks polos dari node hast (untuk id subjudul). */
function textOf(node: ElementContent | Element | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.value;
  if ("children" in node) return node.children.map((c) => textOf(c as ElementContent)).join("");
  return "";
}

/** Paragraf yang isinya hanya satu media/tautan YouTube ditampilkan sebagai figur penuh, bukan <p>. */
function soloChild(node: Element | undefined): Element | null {
  if (!node) return null;
  const kids = node.children.filter((c) => !(c.type === "text" && !c.value.trim()));
  if (kids.length !== 1 || kids[0].type !== "element") return null;
  return kids[0];
}

function Figure({ src, caption }: { src: string; caption: string }) {
  if (!isSafeMediaSrc(src)) return null;
  const kind = mediaKind(src);
  let media: ReactNode;
  if (kind === "youtube") {
    media = (
      <div className={styles.embed}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youTubeId(src)}?rel=0`}
          title={caption || "Video YouTube"}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  } else if (kind === "video") {
    media = <video src={src} controls playsInline preload="metadata" className={styles.video} aria-label={caption || "Video"} />;
  } else {
    // eslint-disable-next-line @next/next/no-img-element -- gambar di isi artikel berasal dari banyak sumber
    media = <img src={src} alt={caption} loading="lazy" decoding="async" className={styles.image} />;
  }
  return (
    <figure className={styles.figure}>
      {media}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/**
 * Beri id pada subjudul (sama dengan articleOutline) sekali per parse, supaya hasil
 * server & browser identik walau komponen dirender dua kali. "# Judul" di isi artikel
 * diturunkan jadi subjudul: halaman sudah punya satu <h1> (judul artikel).
 */
function rehypeHeadingIds() {
  return (tree: Root) => {
    const seen = new Map<string, number>();
    const walk = (node: Root | Element) => {
      for (const child of node.children) {
        if (child.type !== "element") continue;
        if (child.tagName === "h1") child.tagName = "h2";
        if (child.tagName === "h2" || child.tagName === "h3") {
          const base = headingSlug(textOf(child));
          const n = seen.get(base) ?? 0;
          seen.set(base, n + 1);
          child.properties = { ...child.properties, id: n ? `${base}-${n + 1}` : base };
        } else {
          walk(child);
        }
      }
    };
    walk(tree);
  };
}

const components: Components = {
  p({ node, children }) {
    const only = soloChild(node);
    if (only?.tagName === "img") return <Figure src={String(only.properties.src ?? "")} caption={String(only.properties.alt ?? "")} />;
    if (only?.tagName === "a") {
      const href = String(only.properties.href ?? "");
      // Tautan YouTube yang berdiri sendiri di satu baris → pemutar.
      if (youTubeId(href) && textOf(only).trim() === href.trim()) return <Figure src={href} caption="" />;
    }
    return <p>{children}</p>;
  },
  img({ src, alt }) {
    // Gambar di tengah kalimat: tetap tampil, tanpa figur.
    const s = typeof src === "string" ? src : "";
    if (!isSafeMediaSrc(s) || mediaKind(s) !== "image") return null;
    // eslint-disable-next-line @next/next/no-img-element -- gambar inline di isi artikel
    return <img src={s} alt={alt ?? ""} loading="lazy" className={styles.inlineImage} />;
  },
  a({ href, children }) {
    const external = !!href && /^https?:\/\//i.test(href);
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
  table({ children }) {
    return (
      <div className={styles.tableWrap}>
        <table>{children}</table>
      </div>
    );
  },
};

/** `wide`: gambar & video sedikit melebar di layar lebar (halaman baca, bukan pratinjau admin). */
export default function MarkdownContent({ content, wide = false }: { content: string; wide?: boolean }) {
  if (!content) return null;
  return (
    <div className={`${styles.content} ${wide ? styles.wide : ""}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHeadingIds]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
