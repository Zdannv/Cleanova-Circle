import prisma from "./prisma";

export type NotifyInput = { type: string; title: string; body?: string; href?: string | null };

/** Simpan notifikasi di dalam web (best-effort: kegagalan tidak membatalkan aksi utama). */
export async function notify(userId: string | null | undefined, n: NotifyInput) {
  if (!userId) return;
  try {
    await prisma.notification.create({ data: { userId, type: n.type, title: n.title.slice(0, 140), body: (n.body ?? "").slice(0, 280), href: n.href ?? null } });
  } catch (err) {
    console.error("[notify] gagal menyimpan notifikasi:", err);
  }
}
