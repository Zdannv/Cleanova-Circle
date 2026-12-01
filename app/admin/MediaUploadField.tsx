"use client";

import { useRef, useState } from "react";
import { uploadMedia } from "../../lib/upload-client";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, VIDEO_TYPES, type UploadFolder } from "../../lib/upload-rules";
import { isVideoSrc } from "../../lib/landing";

export type VideoMeta = { poster: string; duration: number; vertical: boolean };

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  /** Jenis file yang diterima. */
  accept?: "image" | "video" | "both";
  /** Folder di bucket Supabase. */
  folder?: Extract<UploadFolder, "products" | "articles" | "videos" | "landing">;
  /** Rasio pratinjau, mis. "aspect-[9/16]". */
  aspect?: string;
  hint?: string;
  /** Dipanggil setelah video diunggah: poster otomatis, durasi, orientasi. */
  onVideoMeta?: (meta: VideoMeta) => void;
  compact?: boolean;
};

/** Ambil satu frame dari video sebagai poster JPG + baca durasi & orientasi. */
function readVideo(file: File): Promise<{ blob: Blob | null; duration: number; vertical: boolean }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = url;
    const done = (blob: Blob | null) => {
      const result = { blob, duration: video.duration || 0, vertical: video.videoHeight > video.videoWidth };
      URL.revokeObjectURL(url);
      resolve(result);
    };
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(1, (video.duration || 1) * 0.15);
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 720 / Math.max(video.videoWidth, 1));
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((b) => done(b), "image/jpeg", 0.85);
      } catch {
        done(null);
      }
    };
    video.onerror = () => done(null);
  });
}

export default function MediaUploadField({
  label,
  value,
  onChange,
  accept = "image",
  folder = "landing",
  aspect = "aspect-[16/9]",
  hint,
  onVideoMeta,
  compact = false,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showUrl, setShowUrl] = useState(false);
  const busy = status !== null;

  const imageAccept = Object.keys(IMAGE_TYPES).join(",");
  const videoAccept = Object.keys(VIDEO_TYPES).join(",");
  const acceptAttr = accept === "image" ? imageAccept : accept === "video" ? videoAccept : `${imageAccept},${videoAccept}`;
  const hintText =
    hint ?? (accept === "image" ? "JPG/PNG/WEBP, maks. 5 MB." : accept === "video" ? "MP4, maks. 50 MB. Poster dibuat otomatis." : "Gambar (maks. 5 MB) atau video MP4 (maks. 50 MB).");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    setError(null);

    const isVideo = file.type in VIDEO_TYPES;
    const isImage = file.type in IMAGE_TYPES;
    if ((accept === "image" && !isImage) || (accept === "video" && !isVideo) || (!isImage && !isVideo)) {
      setError(accept === "video" ? "File harus video MP4, WEBM, atau MOV." : accept === "image" ? "File harus gambar JPG, PNG, WEBP, GIF, atau AVIF." : "File harus gambar atau video.");
      return;
    }
    if (isImage && file.size > MAX_IMAGE_BYTES) return setError("Ukuran gambar maksimal 5 MB.");
    if (isVideo && file.size > MAX_VIDEO_BYTES) return setError("Ukuran video maksimal 50 MB. Kompres dulu sebelum diunggah.");

    try {
      if (isVideo) {
        setStatus("Membaca video…");
        const meta = await readVideo(file);
        setStatus("Mengunggah video…");
        const url = await uploadMedia(file, folder, file.type);
        let poster = "";
        if (meta.blob) {
          setStatus("Membuat poster…");
          poster = await uploadMedia(meta.blob, folder, "image/jpeg");
        }
        onChange(url);
        onVideoMeta?.({ poster, duration: Math.round(meta.duration), vertical: meta.vertical });
      } else {
        setStatus("Mengunggah gambar…");
        onChange(await uploadMedia(file, folder, file.type));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload gagal. Coba lagi.");
    } finally {
      setStatus(null);
    }
  };

  const isVideoValue = isVideoSrc(value);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-sm font-medium text-stone-700 dark:text-stone-300">{label}</span>
        <button type="button" onClick={() => setShowUrl((v) => !v)} className="text-xs font-medium text-stone-400 hover:text-plum">
          {showUrl ? "Tutup URL" : "Pakai URL"}
        </button>
      </div>

      <div className={`group relative w-full overflow-hidden rounded-xl border border-stone-200 bg-mist dark:border-stone-700 dark:bg-stone-950 ${aspect} ${compact ? "max-h-56" : ""}`}>
        {value ? (
          isVideoValue ? (
            <video key={value} src={value} muted loop playsInline autoPlay className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-stone-500 hover:bg-stone-100/60 dark:hover:bg-stone-900"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
            </svg>
            <span className="text-xs font-semibold">Pilih {accept === "video" ? "video" : accept === "both" ? "file" : "gambar"}</span>
          </button>
        )}

        {value && !busy && (
          <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
            <button type="button" onClick={() => inputRef.current?.click()} className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm hover:bg-white">
              Ganti
            </button>
            <button type="button" onClick={() => onChange("")} className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-rose-600 shadow-sm hover:bg-white">
              Hapus
            </button>
          </div>
        )}

        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-white/80 backdrop-blur-sm dark:bg-stone-950/80">
            <span className="flex items-center gap-2 text-xs font-semibold text-plum dark:text-lavender">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              {status}
            </span>
          </div>
        )}
      </div>

      {showUrl && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder="https://… atau /media/…"
          className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-ink focus:border-amber-400 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-white"
        />
      )}

      <input ref={inputRef} type="file" accept={acceptAttr} className="hidden" onChange={handleFile} disabled={busy} />
      {error ? <p className="text-xs text-rose-600">{error}</p> : <p className="text-xs text-stone-400">{hintText}</p>}
    </div>
  );
}
