"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatDuration, getVideoThumbnail, isFileVideo, isVerticalVideo } from "../../../lib/video";

export type CardVideo = {
  id: string;
  title: string;
  url: string;
  thumbnailUrl?: string | null;
  isVertical?: boolean | null;
  durationSeconds?: number | null;
  categoryName?: string | null;
};

export type CardProgress = { watchedSeconds: number; isCompleted: boolean } | null | undefined;

type Props = {
  video: CardVideo;
  progress?: CardProgress;
  likeCount?: number;
  /** Paksa bentuk kartu; default mengikuti orientasi video. */
  shape?: "vertical" | "landscape";
  className?: string;
};

export default function VideoCard({ video, progress, likeCount, shape, className = "" }: Props) {
  const vertical = shape ? shape === "vertical" : isVerticalVideo(video);
  const thumb = getVideoThumbnail(video, "hq");
  const duration = formatDuration(video.durationSeconds);
  const canPreview = isFileVideo(video.url);
  const previewRef = useRef<HTMLVideoElement>(null);
  const [previewing, setPreviewing] = useState(false);

  const percent =
    progress && !progress.isCompleted && video.durationSeconds
      ? Math.min(100, Math.round((progress.watchedSeconds / video.durationSeconds) * 100))
      : null;

  const startPreview = () => {
    if (!canPreview || window.matchMedia("(hover: none)").matches) return;
    setPreviewing(true);
    const v = previewRef.current;
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  };
  const stopPreview = () => {
    setPreviewing(false);
    previewRef.current?.pause();
  };

  return (
    <Link
      href={`/dashboard/videos/${video.id}`}
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
      className={`group block ${className}`}
    >
      <div
        className={`relative overflow-hidden rounded-2xl bg-lavender-soft dark:bg-stone-800 ${
          vertical ? "aspect-[9/16]" : "aspect-video"
        }`}
      >
        {thumb ? (
          <Image
            src={thumb}
            alt={video.title}
            fill
            unoptimized
            sizes={vertical ? "(max-width: 640px) 50vw, 240px" : "(max-width: 640px) 100vw, 33vw"}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-amber-200 to-amber-400 dark:from-stone-700 dark:to-stone-800" />
        )}

        {canPreview && (
          <video
            ref={previewRef}
            src={previewing ? video.url : undefined}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${previewing ? "opacity-100" : "opacity-0"}`}
          />
        )}

        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${
            vertical ? "from-black/75 via-black/10 to-transparent" : "from-black/40 via-transparent to-transparent"
          }`}
        />

        {/* Status */}
        {progress?.isCompleted ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Selesai
          </span>
        ) : null}

        {duration && (
          <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
            {duration}
          </span>
        )}

        {/* Play button */}
        <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-plum opacity-0 shadow-lg backdrop-blur-sm transition-all duration-300 group-hover:opacity-100 group-hover:scale-100 scale-90">
          <svg className="ml-0.5 h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>

        {vertical && (
          <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 text-white">
            {video.categoryName && (
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-lavender">{video.categoryName}</p>
            )}
            <h3 className="text-sm font-semibold leading-snug line-clamp-3">{video.title}</h3>
            {likeCount !== undefined && likeCount > 0 && (
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-white/80">
                <svg className="h-3 w-3 fill-rose-300" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                </svg>
                {likeCount} suka
              </p>
            )}
          </div>
        )}

        {percent !== null && percent > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
            <div className="h-full bg-lavender" style={{ width: `${percent}%` }} />
          </div>
        )}
      </div>

      {!vertical && (
        <div className="mt-3">
          {video.categoryName && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">{video.categoryName}</p>
          )}
          <h3 className="mt-1 font-semibold leading-snug text-ink dark:text-white line-clamp-2">{video.title}</h3>
        </div>
      )}
    </Link>
  );
}
