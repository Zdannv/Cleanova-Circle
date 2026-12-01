/**
 * Aturan unggah file ke bucket Supabase. Dipakai server (validasi sebelum memberi izin unggah)
 * dan klien (pesan error lebih awal). Batas yang sama juga dipasang di setelan bucket.
 */

/** Folder yang boleh diisi member (foto Lemari, Galeri, ulasan). */
export const MEMBER_FOLDERS = ["members/lemari", "members/galeri", "members/ulasan"] as const;
/** Folder konten yang hanya boleh diisi admin. */
export const ADMIN_FOLDERS = ["products", "articles", "videos", "landing"] as const;

export type UploadFolder = (typeof MEMBER_FOLDERS)[number] | (typeof ADMIN_FOLDERS)[number];

export const IMAGE_TYPES: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
export const VIDEO_TYPES: Readonly<Record<string, string>> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export type UploadRequest = { folder: string; contentType: string; size: number };

export function isUploadFolder(folder: string): folder is UploadFolder {
  return (MEMBER_FOLDERS as readonly string[]).includes(folder) || (ADMIN_FOLDERS as readonly string[]).includes(folder);
}

/** Validasi permintaan unggah. Member hanya boleh foto di folder members/*; admin boleh semua folder. */
export function checkUpload(input: UploadRequest, isAdmin: boolean): { ok: true; ext: string } | { ok: false; error: string } {
  const folder = String(input?.folder ?? "");
  const contentType = String(input?.contentType ?? "").toLowerCase();
  const size = Number(input?.size);

  if (!isUploadFolder(folder)) return { ok: false, error: "Tujuan unggahan tidak dikenal." };
  const memberFolder = (MEMBER_FOLDERS as readonly string[]).includes(folder);
  if (!memberFolder && !isAdmin) return { ok: false, error: "Kamu tidak punya akses untuk mengunggah ke sini." };

  const imageExt = IMAGE_TYPES[contentType];
  const videoExt = VIDEO_TYPES[contentType];
  if (!imageExt && !(videoExt && !memberFolder)) {
    return { ok: false, error: memberFolder ? "File harus berupa foto (JPG, PNG, atau WEBP)." : "Format file tidak didukung." };
  }

  if (!Number.isFinite(size) || size <= 0) return { ok: false, error: "File kosong atau rusak." };
  if (imageExt && size > MAX_IMAGE_BYTES) return { ok: false, error: "Ukuran gambar maksimal 5 MB." };
  if (videoExt && size > MAX_VIDEO_BYTES) return { ok: false, error: "Ukuran video maksimal 50 MB." };

  return { ok: true, ext: imageExt ?? videoExt };
}

/** Path unik di bucket, dibuat server — klien tidak bisa memilih nama file sendiri. */
export function uploadPath(folder: UploadFolder, ext: string, random: string, now = Date.now()): string {
  return `${folder}/${now}-${random.replace(/[^a-z0-9]/gi, "").slice(0, 12)}.${ext}`;
}
