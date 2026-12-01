"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { supabase, SUPABASE_BUCKET } from "../lib/supabase";

const MAX_RAW = 20 * 1024 * 1024;
const MAX_SIDE = 1600;

/** Perkecil foto dari HP (sering 3–10 MB) jadi JPEG ±300 KB sebelum diunggah. */
async function compress(file: File): Promise<Blob> {
  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    source = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Format foto tidak didukung."));
      img.src = URL.createObjectURL(file);
    });
  }
  const w = "naturalWidth" in source ? source.naturalWidth : source.width;
  const h = "naturalHeight" in source ? source.naturalHeight : source.height;
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pemrosesan foto.");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source) source.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal memproses foto."))), "image/jpeg", 0.84));
}

type Props = {
  value: string;
  onChange: (url: string) => void;
  /** Subfolder di bawah members/. */
  folder: "lemari" | "galeri" | "ulasan";
  label: string;
  aspect?: string;
  className?: string;
  /** Teks kecil di dalam kotak kosong. */
  placeholder?: string;
};

export default function PhotoUpload({ value, onChange, folder, label, aspect = "aspect-square", className = "", placeholder = "Ketuk untuk pilih foto" }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) return setError("File harus berupa foto.");
    if (file.size > MAX_RAW) return setError("Ukuran foto maksimal 20 MB.");
    setBusy(true);
    try {
      const blob = await compress(file);
      const path = `members/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error: upErr } = await supabase.storage.from(SUPABASE_BUCKET).upload(path, blob, { cacheControl: "31536000", upsert: false, contentType: "image/jpeg" });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(path);
      onChange(data.publicUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengunggah foto. Coba lagi.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className={className}>
      <span className="mb-1.5 block text-sm font-medium text-stone-600 dark:text-stone-300">{label}</span>
      <div className={`group relative ${aspect} overflow-hidden rounded-2xl border border-dashed border-stone-300 bg-lavender-soft/50 dark:border-stone-700 dark:bg-stone-800/60 ${value ? "border-solid" : ""}`}>
        {value ? (
          <>
            <Image src={value} alt={label} fill unoptimized sizes="320px" className="object-cover" />
            <div className="absolute inset-x-2 bottom-2 flex gap-1.5">
              <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="flex-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink backdrop-blur hover:bg-white">
                Ganti
              </button>
              <button type="button" onClick={() => onChange("")} disabled={busy} aria-label={`Hapus ${label}`} className="rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-black/70">
                Hapus
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-stone-500 transition-colors hover:bg-lavender-soft dark:text-stone-400 dark:hover:bg-stone-800"
          >
            <svg className="h-7 w-7 text-plum/70 dark:text-lavender/70" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" />
            </svg>
            <span className="text-xs font-medium">{placeholder}</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-white/70 dark:bg-stone-900/70" role="status">
            <span className="flex items-center gap-2 text-xs font-semibold text-plum dark:text-lavender">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
              Mengunggah…
            </span>
          </div>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-rose-600" role="alert">{error}</p>}
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
