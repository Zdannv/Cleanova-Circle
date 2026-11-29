// Helper bersama untuk video: YouTube maupun file MP4 (Supabase Storage).

export type VideoLike = {
  url: string;
  thumbnailUrl?: string | null;
  isVertical?: boolean | null;
};

export function getYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.searchParams.get("v")) return parsed.searchParams.get("v");
    if (parsed.hostname === "youtu.be") return parsed.pathname.slice(1).split("?")[0];
    if (parsed.pathname.startsWith("/embed/")) return parsed.pathname.split("/embed/")[1].split("?")[0];
    if (parsed.pathname.startsWith("/shorts/")) return parsed.pathname.split("/shorts/")[1].split("?")[0];
  } catch {
    return null;
  }
  return null;
}

/** true jika URL mengarah ke file video langsung (mp4/webm/mov). */
export function isFileVideo(url: string): boolean {
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url);
}

/** Thumbnail terbaik yang tersedia untuk sebuah video. */
export function getVideoThumbnail(video: VideoLike, quality: "hq" | "max" = "hq"): string | null {
  if (video.thumbnailUrl) return video.thumbnailUrl;
  const yt = getYouTubeId(video.url);
  if (yt) return `https://img.youtube.com/vi/${yt}/${quality === "max" ? "maxresdefault" : "hqdefault"}.jpg`;
  return null;
}

/** Video vertikal: ditandai admin, atau YouTube Shorts. */
export function isVerticalVideo(video: VideoLike): boolean {
  return !!video.isVertical || video.url.includes("/shorts/");
}

export function formatDuration(totalSeconds?: number | null): string | null {
  if (!totalSeconds || totalSeconds <= 0) return null;
  const s = Math.round(totalSeconds);
  const m = Math.floor(s / 60);
  const rest = String(s % 60).padStart(2, "0");
  return `${m}:${rest}`;
}
