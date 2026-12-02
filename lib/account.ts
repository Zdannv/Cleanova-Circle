import { createClient } from "@supabase/supabase-js";
import prisma from "./prisma";
import { SUPABASE_BUCKET } from "./supabase";

/** Path file di bucket dari URL publiknya. Hanya folder `members/` — foto produk & konten tidak pernah ikut terhapus. */
export function memberPhotoPath(url: string | null | undefined): string | null {
  const marker = `/storage/v1/object/public/${SUPABASE_BUCKET}/`;
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  if (!url || !base || !url.startsWith(base + marker)) return null;
  const path = url.slice((base + marker).length);
  return /^members\/[a-z]+\/[\w.-]+$/.test(path) && !path.includes("..") ? path : null;
}

/**
 * Hapus akun beserta data Circle-nya (Lemari, Galeri, ulasan, komentar, catatan, progres, notifikasi) dan fotonya
 * di storage. Pesanan tetap disimpan untuk pembukuan, tapi lepas dari akun (userId jadi null).
 */
export async function deleteUserAccount(userId: string) {
  const [items, posts, reviews] = await Promise.all([
    prisma.jewelryItem.findMany({ where: { userId }, select: { photoUrl: true } }),
    prisma.glowPost.findMany({ where: { userId }, select: { beforeUrl: true, afterUrl: true } }),
    prisma.productReview.findMany({ where: { userId }, select: { photoUrl: true } }),
  ]);
  const urls = [...new Set([...items.map((i) => i.photoUrl), ...posts.flatMap((p) => [p.beforeUrl, p.afterUrl]), ...reviews.map((r) => r.photoUrl)])].filter(
    (u): u is string => !!memberPhotoPath(u)
  );

  await prisma.user.delete({ where: { id: userId } });

  // Foto dihapus terakhir dan best-effort: akunnya sudah hilang, kegagalan storage tidak boleh tampil sebagai gagal hapus akun.
  if (urls.length) await removeUnusedPhotos(urls).catch((err) => console.error(`[account] foto milik ${userId} gagal dihapus:`, err));
}

/**
 * URL foto dikirim dari browser, jadi seseorang bisa saja menempelkan URL foto member lain di koleksinya.
 * Foto yang masih dipakai akun lain tidak boleh ikut terhapus.
 */
async function removeUnusedPhotos(urls: string[]) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !key) return;

  const [items, posts, reviews] = await Promise.all([
    prisma.jewelryItem.findMany({ where: { photoUrl: { in: urls } }, select: { photoUrl: true } }),
    prisma.glowPost.findMany({ where: { OR: [{ beforeUrl: { in: urls } }, { afterUrl: { in: urls } }] }, select: { beforeUrl: true, afterUrl: true } }),
    prisma.productReview.findMany({ where: { photoUrl: { in: urls } }, select: { photoUrl: true } }),
  ]);
  const inUse = new Set([...items.map((i) => i.photoUrl), ...posts.flatMap((p) => [p.beforeUrl, p.afterUrl]), ...reviews.map((r) => r.photoUrl)]);
  const paths = urls.filter((u) => !inUse.has(u)).map((u) => memberPhotoPath(u)!);
  if (paths.length === 0) return;

  const storage = createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
  const { error } = await storage.from(SUPABASE_BUCKET).remove(paths);
  if (error) throw error;
}
