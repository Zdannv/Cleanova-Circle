/**
 * Media di dalam isi artikel (Markdown). Sintaksnya Markdown biasa supaya tidak perlu
 * perubahan database:
 *   ![Keterangan](https://…/foto.jpg)    → gambar + keterangan
 *   ![Keterangan](https://…/video.mp4)   → video + keterangan
 *   ![Keterangan](https://youtu.be/ID)   → video YouTube
 *   https://www.youtube.com/watch?v=ID   (sendirian di satu baris) → video YouTube
 */

export type MediaKind = "image" | "video" | "youtube";

const YT = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#].*)?$/;

/** ID video YouTube dari tautan, atau null bila bukan tautan YouTube. */
export function youTubeId(url: string | null | undefined): string | null {
  const m = String(url ?? "").trim().match(YT);
  return m ? m[1] : null;
}

export const isVideoFile = (src: string | null | undefined) => !!src && /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src);

export function mediaKind(src: string | null | undefined): MediaKind {
  if (youTubeId(src)) return "youtube";
  if (isVideoFile(src)) return "video";
  return "image";
}

/** Hanya tautan http(s) atau path lokal yang boleh dipakai sebagai sumber media. */
export const isSafeMediaSrc = (src: string | null | undefined) => !!src && /^(https?:\/\/|\/(?!\/))/i.test(src.trim());

/** id anchor untuk subjudul, mis. "Cara rendam perak" → "cara-rendam-perak". */
export function headingSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "")
      .slice(0, 60) || "bagian"
  );
}

const cleanInline = (s: string) =>
  s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|\*|_|`)/g, "")
    .trim();

/** Daftar subjudul (##, ###) untuk daftar isi. Mengabaikan blok kode. */
export function articleOutline(md: string): { depth: 2 | 3; text: string; id: string }[] {
  const out: { depth: 2 | 3; text: string; id: string }[] = [];
  const seen = new Map<string, number>();
  let inCode = false;
  for (const line of md.split("\n")) {
    if (/^\s*```/.test(line)) inCode = !inCode;
    if (inCode) continue;
    const m = line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const text = cleanInline(m[2]);
    if (!text) continue;
    const base = headingSlug(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    // "#" di isi artikel ditampilkan sebagai subjudul ## (lihat MarkdownContent).
    out.push({ depth: m[1].length === 3 ? 3 : 2, text, id: n ? `${base}-${n + 1}` : base });
  }
  return out;
}

/** Semua gambar (bukan video) di isi artikel, untuk data terstruktur & pratinjau. */
export function articleImages(md: string): string[] {
  const out: string[] = [];
  for (const m of md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
    if (isSafeMediaSrc(m[1]) && mediaKind(m[1]) === "image") out.push(m[1]);
  }
  return out;
}

/** Sintaks Markdown untuk disisipkan editor. Keterangan dibersihkan dari karakter yang merusak sintaks. */
export function mediaMarkdown(src: string, caption: string): string {
  const alt = caption.replace(/[[\]\n]/g, " ").trim();
  return `![${alt}](${src.trim()})`;
}
