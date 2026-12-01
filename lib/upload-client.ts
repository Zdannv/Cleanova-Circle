"use client";

import { supabase, SUPABASE_BUCKET } from "./supabase";
import { requestUploadAction } from "../app/actions/upload";
import type { UploadFolder } from "./upload-rules";

/** Unggah satu file ke bucket lewat izin dari server. Mengembalikan URL publiknya. */
export async function uploadMedia(file: Blob, folder: UploadFolder, contentType: string): Promise<string> {
  const ticket = await requestUploadAction({ folder, contentType, size: file.size });
  if (!ticket.ok) throw new Error(ticket.error);

  const bucket = supabase.storage.from(SUPABASE_BUCKET);
  const options = { contentType, cacheControl: "31536000" };
  const { error } = ticket.token
    ? await bucket.uploadToSignedUrl(ticket.path, ticket.token, file, options)
    : await bucket.upload(ticket.path, file, { ...options, upsert: false });
  if (error) throw new Error(error.message || "Gagal mengunggah. Coba lagi.");
  return ticket.publicUrl;
}
