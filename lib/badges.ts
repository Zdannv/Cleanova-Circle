import prisma from "./prisma";

export type BadgeKey = "first-care" | "on-time" | "streak" | "collector" | "glow-star" | "loved" | "reviewer";

export type Badge = {
  key: BadgeKey;
  title: string;
  description: string;
  earned: boolean;
  current: number;
  target: number;
};

const DAY = 86400000;
const TZ = 7 * 3600000;
/** Indeks minggu WIB (Senin sebagai awal minggu). */
const weekIndex = (d: Date) => Math.floor((d.getTime() + TZ + 3 * DAY) / (7 * DAY));

/** Hitung lencana dari aktivitas nyata member (tidak disimpan — selalu konsisten dengan data). */
export async function userBadges(userId: string): Promise<Badge[]> {
  const [items, glowApproved, reactions, reviews] = await Promise.all([
    prisma.jewelryItem.findMany({ where: { userId }, select: { intervalDays: true, CareLog: { select: { cleanedAt: true }, orderBy: { cleanedAt: "asc" } } } }),
    prisma.glowPost.count({ where: { userId, status: "APPROVED" } }),
    prisma.glowReaction.count({ where: { Post: { userId }, NOT: { userId } } }),
    prisma.productReview.count({ where: { userId } }),
  ]);

  const logs = items.flatMap((it) => it.CareLog.map((l) => l.cleanedAt));
  let onTime = 0;
  for (const it of items) {
    for (let i = 1; i < it.CareLog.length; i++) {
      const gap = (it.CareLog[i].cleanedAt.getTime() - it.CareLog[i - 1].cleanedAt.getTime()) / DAY;
      if (gap <= it.intervalDays + 2) onTime++;
    }
  }
  // Minggu beruntun (berakhir di minggu ini atau minggu lalu) yang punya catatan perawatan.
  const weeks = new Set(logs.map(weekIndex));
  const thisWeek = weekIndex(new Date());
  let streak = 0;
  for (let w = weeks.has(thisWeek) ? thisWeek : thisWeek - 1; weeks.has(w); w--) streak++;

  const def: [BadgeKey, string, string, number, number][] = [
    ["first-care", "Langkah Pertama", "Catat perawatan pertamamu di Lemari.", logs.length, 1],
    ["on-time", "Rajin Merawat", "Rawat tepat waktu 5 kali sesuai jadwal.", onTime, 5],
    ["streak", "Konsisten 4 Minggu", "Merawat koleksi 4 minggu berturut-turut.", streak, 4],
    ["collector", "Kolektor", "Simpan 5 barang di Lemari Perhiasan.", items.length, 5],
    ["glow-star", "Bintang Galeri", "Postingan before–after tampil di Galeri Kilau.", glowApproved, 1],
    ["loved", "Disukai Banyak", "Terima 10 Kinclong dari member lain.", reactions, 10],
    ["reviewer", "Pengulas", "Tulis ulasan untuk produk yang kamu beli.", reviews, 1],
  ];
  return def.map(([key, title, description, current, target]) => ({ key, title, description, current: Math.min(current, target), target, earned: current >= target }));
}

export const earnedKeys = (badges: Badge[]) => new Set(badges.filter((b) => b.earned).map((b) => b.key));
