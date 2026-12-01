"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "../../../api/auth/[...nextauth]/route";
import prisma from "../../../../lib/prisma";
import { notify } from "../../../../lib/notify";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { hitRateLimit, waitText } from "../../../../lib/rate-limit";
import { COMMENT_MAX, NOTE_MAX } from "../../../../lib/validations";

export type TextActionResult = { ok: true } | { ok: false; error: string };

export async function addNoteAction(videoId: string, content: string): Promise<TextActionResult> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
  const text = String(content ?? "").trim();
  if (!text) return { ok: false, error: "Catatan masih kosong." };
  if (text.length > NOTE_MAX) return { ok: false, error: `Catatan maksimal ${NOTE_MAX} karakter.` };
  const limit = await hitRateLimit(`note:user:${session.user.id}`, 60, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: `Terlalu banyak catatan. Coba lagi dalam ${waitText(limit.retryAfterSec)}.` };
  const video = await prisma.video.findUnique({ where: { id: String(videoId) }, select: { id: true } });
  if (!video) return { ok: false, error: "Video tidak ditemukan." };

  await prisma.note.create({
    data: {
      id: randomUUID(),
      userId: session.user.id as string,
      videoId: video.id,
      content: text,
      timestamp: 0
    }
  });

  revalidatePath(`/dashboard/videos/${video.id}`);
  return { ok: true };
}

export async function deleteNoteAction(noteId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("Unauthorized");
  
  // Verify ownership before deleting
  const note = await prisma.note.findUnique({ where: { id: noteId }});
  if (!note || note.userId !== session.user.id) {
    throw new Error("Unauthorized or not found");
  }
  
  await prisma.note.delete({
    where: { id: noteId }
  });
  
  revalidatePath(`/dashboard/videos/${note.videoId}`);
}

export async function updateWatchedSecondsAction(videoId: string, watchedSeconds: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("Unauthorized");

  const userId = session.user.id as string;
  const progressId = `${userId}_${videoId}`;

  const existing = await prisma.progress.findFirst({
    where: { userId, videoId }
  });

  if (existing) {
    // Hanya update jika durasi yang baru lebih besar (tidak rewind)
    if (watchedSeconds > existing.watchedSeconds) {
      await prisma.progress.update({
        where: { id: existing.id },
        data: { watchedSeconds }
      });
    }
  } else {
    // Buat record baru saat pertama kali user mulai menonton
    await prisma.progress.create({
      data: {
        id: progressId,
        userId,
        videoId,
        isCompleted: false,
        watchedSeconds
      }
    });
  }
  // Tidak revalidatePath di sini agar tidak re-render setiap detik
}

export async function markVideoCompletedAction(videoId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("Unauthorized");

  const userId = session.user.id as string;
  const progressId = `${userId}_${videoId}`;

  const existing = await prisma.progress.findFirst({
    where: { userId, videoId }
  });

  if (existing) {
    await prisma.progress.update({
      where: { id: existing.id },
      data: { isCompleted: true }
    });
  } else {
    await prisma.progress.create({
      data: {
        id: progressId,
        userId,
        videoId,
        isCompleted: true,
        watchedSeconds: 0
      }
    });
  }

  revalidatePath(`/dashboard/videos/${videoId}`);
}

export async function toggleBookmarkAction(videoId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("Unauthorized");

  const userId = session.user.id as string;

  const existing = await prisma.bookmark.findFirst({
    where: { userId, videoId }
  });

  if (existing) {
    await prisma.bookmark.delete({
      where: { id: existing.id }
    });
  } else {
    await prisma.bookmark.create({
      data: {
        id: randomUUID(),
        userId,
        videoId
      }
    });
  }

  revalidatePath(`/dashboard/videos/${videoId}`);
}

export async function addCommentAction(videoId: string, content: string, parentId?: string): Promise<TextActionResult> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
  const text = String(content ?? "").trim();
  if (!text) return { ok: false, error: "Komentar masih kosong." };
  if (text.length > COMMENT_MAX) return { ok: false, error: `Komentar maksimal ${COMMENT_MAX} karakter.` };
  const limit = await hitRateLimit(`comment:user:${session.user.id}`, 15, 10 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: `Kamu berkomentar terlalu cepat. Coba lagi dalam ${waitText(limit.retryAfterSec)}.` };

  const video = await prisma.video.findUnique({ where: { id: String(videoId) }, select: { id: true } });
  if (!video) return { ok: false, error: "Video tidak ditemukan." };
  if (parentId) {
    // Balasan harus menempel ke komentar di video yang sama.
    const parentOk = await prisma.comment.findFirst({ where: { id: String(parentId), videoId: video.id }, select: { id: true } });
    if (!parentOk) return { ok: false, error: "Komentar yang dibalas sudah tidak ada." };
  }

  await prisma.comment.create({
    data: {
      id: randomUUID(),
      userId: session.user.id as string,
      videoId: video.id,
      content: text,
      parentId: parentId || null,
    }
  });

  if (parentId) {
    const parent = await prisma.comment.findUnique({ where: { id: parentId }, select: { userId: true, Video: { select: { title: true } } } });
    if (parent && parent.userId !== session.user.id) {
      await notify(parent.userId, {
        type: "comment-reply",
        title: `${(session.user.name ?? "Seseorang").split(" ")[0]} membalas komentarmu`,
        body: `${text.slice(0, 120)}${parent.Video ? ` — di “${parent.Video.title}”` : ""}`,
        href: `/dashboard/videos/${videoId}`,
      });
    }
  }

  revalidatePath(`/dashboard/videos/${video.id}`);
  return { ok: true };
}

export async function deleteCommentAction(commentId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("Unauthorized");

  const comment = await prisma.comment.findUnique({ where: { id: commentId } });
  // Pemilik komentar atau admin (moderasi) boleh menghapus.
  if (!comment || (comment.userId !== session.user.id && session.user.role !== "ADMIN")) {
    throw new Error("Unauthorized or not found");
  }

  // Balasan tidak ter-cascade di schema — hapus dulu agar tidak gagal FK.
  await prisma.$transaction([
    prisma.comment.deleteMany({ where: { parentId: commentId } }),
    prisma.comment.delete({ where: { id: commentId } }),
  ]);

  revalidatePath(`/dashboard/videos/${comment.videoId}`);
}

export async function toggleLikeAction(videoId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("Unauthorized");

  const userId = session.user.id as string;

  const existing = await prisma.like.findUnique({
    where: { userId_videoId: { userId, videoId } }
  });

  if (existing) {
    await prisma.like.delete({
      where: { userId_videoId: { userId, videoId } }
    });
  } else {
    await prisma.like.create({
      data: { userId, videoId }
    });
  }

  revalidatePath(`/dashboard/videos/${videoId}`);
}
