"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { INTERVAL_OPTIONS, isJewelryType, isMemberPhotoUrl } from "../../../lib/care";
import { earnedKeys, userBadges } from "../../../lib/badges";
import { notify } from "../../../lib/notify";
import { LEMARI_CAPACITY } from "../../../lib/lemari";

/** Bandingkan lencana sebelum/sesudah aksi; simpan notifikasi untuk yang baru didapat. */
async function awardNewBadges(userId: string, before: Set<string>): Promise<string[]> {
  const after = await userBadges(userId);
  const fresh = after.filter((b) => b.earned && !before.has(b.key));
  for (const b of fresh) {
    await notify(userId, { type: "badge", title: `Lencana baru: ${b.title} 🏅`, body: b.description, href: "/dashboard/profile#lencana" });
  }
  return fresh.map((b) => b.title);
}

export type ItemInput = {
  name: string;
  type: string;
  intervalDays: number;
  photoUrl?: string;
  notes?: string;
  remindersOn?: boolean;
  /** "today" = baru dibersihkan hari ini, "never" = belum pernah, atau tanggal YYYY-MM-DD. */
  lastCleaned?: string;
};

export type ItemDTO = {
  id: string;
  name: string;
  type: string;
  photoUrl: string | null;
  intervalDays: number;
  lastCleanedAt: string | null;
  remindersOn: boolean;
  notes: string;
  createdAt: string;
  cleanCount: number;
  /** Tanggal perawatan terakhir (ISO), terbaru dulu, maksimal 6. */
  history: string[];
};

type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const MAX_ITEMS = LEMARI_CAPACITY;

async function requireUser(): Promise<string> {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id as string | undefined;
  if (!id) throw new Error("Unauthorized");
  return id;
}

async function toDTO(id: string): Promise<ItemDTO> {
  const it = await prisma.jewelryItem.findUniqueOrThrow({
    where: { id },
    include: { _count: { select: { CareLog: true } }, CareLog: { orderBy: { cleanedAt: "desc" }, take: 6, select: { cleanedAt: true } } },
  });
  return {
    id: it.id,
    name: it.name,
    type: it.type,
    photoUrl: it.photoUrl,
    intervalDays: it.intervalDays,
    lastCleanedAt: it.lastCleanedAt?.toISOString() ?? null,
    remindersOn: it.remindersOn,
    notes: it.notes,
    createdAt: it.createdAt.toISOString(),
    cleanCount: it._count.CareLog,
    history: it.CareLog.map((l) => l.cleanedAt.toISOString()),
  };
}

function parseInput(input: ItemInput): { error: string } | { data: { name: string; type: string; intervalDays: number; photoUrl: string | null; notes: string; remindersOn: boolean } } {
  const name = String(input.name ?? "").trim().slice(0, 60);
  if (!name) return { error: "Beri nama perhiasannya dulu, mis. \"Cincin perak dari Ibu\"." };
  if (!isJewelryType(input.type)) return { error: "Pilih jenis perhiasan." };
  const intervalDays = Number(input.intervalDays);
  if (!INTERVAL_OPTIONS.includes(intervalDays)) return { error: "Pilih jadwal bersih yang tersedia." };
  const photoUrl = input.photoUrl?.trim() || null;
  if (photoUrl && !isMemberPhotoUrl(photoUrl)) return { error: "Foto tidak valid. Unggah ulang fotonya." };
  return { data: { name, type: input.type, intervalDays, photoUrl, notes: String(input.notes ?? "").trim().slice(0, 300), remindersOn: input.remindersOn !== false } };
}

function parseLastCleaned(v: string | undefined): Date | null {
  if (!v || v === "never") return null;
  if (v === "today") return new Date();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  // Tengah hari WIB supaya tanggal tidak bergeser karena zona waktu.
  const d = new Date(`${v}T12:00:00+07:00`);
  if (Number.isNaN(d.getTime()) || d.getTime() > Date.now()) return new Date();
  return d;
}

function revalidate() {
  revalidatePath("/dashboard/lemari");
  revalidatePath("/dashboard");
}

export async function addJewelryAction(input: ItemInput): Promise<Result<ItemDTO & { newBadges: string[] }>> {
  const userId = await requireUser();
  const before = earnedKeys(await userBadges(userId));
  const parsed = parseInput(input);
  if ("error" in parsed) return { ok: false, error: parsed.error };
  const count = await prisma.jewelryItem.count({ where: { userId } });
  if (count >= MAX_ITEMS) return { ok: false, error: `Lemari penuh (maksimal ${MAX_ITEMS} perhiasan).` };

  const lastCleanedAt = parseLastCleaned(input.lastCleaned);
  const item = await prisma.jewelryItem.create({
    data: { ...parsed.data, userId, lastCleanedAt, ...(lastCleanedAt ? { CareLog: { create: { cleanedAt: lastCleanedAt } } } : {}) },
  });
  const newBadges = await awardNewBadges(userId, before);
  revalidate();
  return { ok: true, data: { ...(await toDTO(item.id)), newBadges } };
}

async function ownItem(userId: string, id: string) {
  const item = await prisma.jewelryItem.findFirst({ where: { id, userId }, select: { id: true } });
  if (!item) throw new Error("Perhiasan tidak ditemukan.");
}

export async function updateJewelryAction(id: string, input: ItemInput): Promise<Result<ItemDTO>> {
  const userId = await requireUser();
  await ownItem(userId, id);
  const parsed = parseInput(input);
  if ("error" in parsed) return { ok: false, error: parsed.error };
  await prisma.jewelryItem.update({ where: { id }, data: { ...parsed.data, lastRemindedAt: null } });
  revalidate();
  return { ok: true, data: await toDTO(id) };
}

export async function deleteJewelryAction(id: string): Promise<Result> {
  const userId = await requireUser();
  await ownItem(userId, id);
  await prisma.jewelryItem.delete({ where: { id } });
  revalidate();
  return { ok: true, data: undefined };
}

export async function markCleanedAction(id: string): Promise<Result<ItemDTO & { newBadges: string[] }>> {
  const userId = await requireUser();
  await ownItem(userId, id);
  const before = earnedKeys(await userBadges(userId));
  const now = new Date();
  await prisma.$transaction([
    prisma.careLog.create({ data: { itemId: id, cleanedAt: now } }),
    prisma.jewelryItem.update({ where: { id }, data: { lastCleanedAt: now, lastRemindedAt: null } }),
  ]);
  const newBadges = await awardNewBadges(userId, before);
  revalidate();
  return { ok: true, data: { ...(await toDTO(id)), newBadges } };
}

/** Batalkan catatan bersih terakhir (mis. salah ketuk). */
export async function undoCleanedAction(id: string): Promise<Result<ItemDTO>> {
  const userId = await requireUser();
  await ownItem(userId, id);
  const logs = await prisma.careLog.findMany({ where: { itemId: id }, orderBy: { cleanedAt: "desc" }, take: 2 });
  if (logs.length === 0) return { ok: false, error: "Tidak ada catatan untuk dibatalkan." };
  await prisma.$transaction([
    prisma.careLog.delete({ where: { id: logs[0].id } }),
    prisma.jewelryItem.update({ where: { id }, data: { lastCleanedAt: logs[1]?.cleanedAt ?? null } }),
  ]);
  revalidate();
  return { ok: true, data: await toDTO(id) };
}

export async function setReminderAction(id: string, on: boolean): Promise<Result> {
  const userId = await requireUser();
  await ownItem(userId, id);
  await prisma.jewelryItem.update({ where: { id }, data: { remindersOn: on } });
  revalidate();
  return { ok: true, data: undefined };
}
