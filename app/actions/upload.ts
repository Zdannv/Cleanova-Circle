"use server";

import { randomUUID } from "crypto";
import { getServerSession } from "next-auth";
import { createClient } from "@supabase/supabase-js";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { SUPABASE_BUCKET } from "../../lib/supabase";
import { checkUpload, uploadPath, type UploadFolder, type UploadRequest } from "../../lib/upload-rules";
import { hitRateLimit, waitText } from "../../lib/rate-limit";

export type UploadTicket = { ok: true; path: string; token: string; publicUrl: string } | { ok: false; error: string };

/** Klien storage dengan kunci service role (hanya di server). Null bila kuncinya belum diatur. */
function serviceBucket() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from(SUPABASE_BUCKET);
}

/**
 * Izin unggah satu file. Server memeriksa sesi, peran, jenis & ukuran file, membuat path-nya,
 * lalu memberi token unggah sekali pakai. Bucket tidak menerima unggahan anonim, jadi tanpa
 * SUPABASE_SERVICE_ROLE_KEY unggahan memang tidak bisa jalan.
 */
export async function requestUploadAction(input: UploadRequest): Promise<UploadTicket> {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "Sesi berakhir. Masuk lagi untuk mengunggah." };
  const isAdmin = session.user.role === "ADMIN";

  const check = checkUpload(input, isAdmin);
  if (!check.ok) return check;

  const limit = await hitRateLimit(`upload:user:${userId}`, isAdmin ? 300 : 40, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: `Terlalu banyak unggahan. Coba lagi dalam ${waitText(limit.retryAfterSec)}.` };

  const path = uploadPath(input.folder as UploadFolder, check.ext, randomUUID());
  const bucket = serviceBucket();
  const publicUrl = `${(process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "")}/storage/v1/object/public/${SUPABASE_BUCKET}/${path}`;

  if (!bucket) {
    console.error("[upload] SUPABASE_SERVICE_ROLE_KEY belum diatur — unggahan tidak bisa diproses.");
    return { ok: false, error: "Unggahan belum dikonfigurasi di server. Hubungi admin." };
  }

  const { data, error } = await bucket.createSignedUploadUrl(path);
  if (error || !data?.token) {
    console.error("[upload] gagal membuat signed upload URL:", error?.message);
    return { ok: false, error: "Gagal menyiapkan unggahan. Coba lagi." };
  }
  return { ok: true, path, token: data.token, publicUrl };
}
