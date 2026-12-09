import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import MarkdownContent from "../app/dashboard/articles/MarkdownContent";
import { articleImages, articleOutline, mediaKind, mediaMarkdown, youTubeId } from "../lib/article-media";
import { stripMarkdown } from "../lib/utils";

const md = [
  "# Panduan perak",
  "",
  "Pembuka artikel.",
  "",
  "## Cara rendam perak",
  "",
  "![Perak sebelum dan sesudah](https://cdn.example.com/a.jpg)",
  "",
  "![Demo rendam 5 menit](https://cdn.example.com/b.mp4)",
  "",
  "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  "",
  "## Cara rendam perak",
  "",
  "### Tips *kecil*",
  "",
  "![x](javascript:alert(1))",
].join("\n");

describe("media di artikel", () => {
  it("mengenali YouTube, video, dan gambar", () => {
    expect(youTubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youTubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ?feature=share")).toBe("dQw4w9WgXcQ");
    expect(youTubeId("https://example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(mediaKind("https://x.supabase.co/a.MP4?t=1")).toBe("video");
    expect(mediaKind("https://x.supabase.co/a.webp")).toBe("image");
    expect(mediaMarkdown("https://x/a.jpg", "Ket [1]\nbaru")).toBe("![Ket  1  baru](https://x/a.jpg)");
  });

  it("membuat daftar isi dengan id unik dan daftar gambar", () => {
    expect(articleOutline(md)).toEqual([
      { depth: 2, text: "Panduan perak", id: "panduan-perak" },
      { depth: 2, text: "Cara rendam perak", id: "cara-rendam-perak" },
      { depth: 2, text: "Cara rendam perak", id: "cara-rendam-perak-2" },
      { depth: 3, text: "Tips kecil", id: "tips-kecil" },
    ]);
    expect(articleImages(md)).toEqual(["https://cdn.example.com/a.jpg"]);
  });

  it("tidak menghitung tautan media sebagai kata", () => {
    expect(stripMarkdown("Halo ![foto](https://x/a.jpg)\nhttps://youtu.be/dQw4w9WgXcQ\ndunia")).toBe("Halo dunia");
  });

  it("menampilkan gambar, video, dan YouTube sebagai figur, tanpa media berbahaya", () => {
    const html = renderToStaticMarkup(createElement(MarkdownContent, { content: md }));
    expect(html).toContain('<figure');
    expect(html).toContain('src="https://cdn.example.com/a.jpg"');
    expect(html).toContain("<figcaption>Perak sebelum dan sesudah</figcaption>");
    expect(html).toMatch(/<video[^>]+src="https:\/\/cdn\.example\.com\/b\.mp4"[^>]*controls/);
    expect(html).toContain('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0"');
    expect(html).toContain('id="cara-rendam-perak"');
    expect(html).toContain('id="cara-rendam-perak-2"');
    // Satu <h1> per halaman: "#" di isi artikel jadi <h2>.
    expect(html).not.toContain("<h1");
    expect(html).toContain('<h2 id="panduan-perak">');
    expect(html).not.toContain("javascript:");
    // Figur tidak boleh berada di dalam <p> (HTML tidak valid).
    expect(html).not.toMatch(/<p>\s*<figure/);
  });
});
