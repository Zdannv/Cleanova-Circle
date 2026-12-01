"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import prisma from "../../lib/prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { promoEmail, sendMail, sendPasswordLinkEmail } from "../../lib/mail";
import { passwordResetToken, passwordResetUrl, promoUnsubscribeUrl } from "../../lib/sign";
import { BroadcastSchema } from "../../lib/validations";
import { LANDING_TEXT_KEYS, resolveSections, resolveWhatsappUrl, type LandingSections, type LandingTextKey } from "../../lib/landing";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }
  return session;
}

const str = (formData: FormData, key: string) => ((formData.get(key) as string | null) ?? "").trim();
const isUniqueError = (e: unknown) => typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
const isValidMediaUrl = (url: string) => /^https?:\/\//i.test(url) || url.startsWith("/");

function revalidateContent() {
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard", "layout");
}

/* ------------------------------- VIDEO ------------------------------- */

function readVideoForm(formData: FormData) {
  const tools = str(formData, "toolsNeeded");
  const duration = parseInt(str(formData, "durationSeconds"), 10);
  return {
    title: str(formData, "title"),
    description: str(formData, "description"),
    url: str(formData, "url"),
    categoryId: str(formData, "categoryId") || null,
    toolsNeeded: tools ? tools.split(",").map((t) => t.trim()).filter(Boolean) : [],
    isFeatured: formData.get("isFeatured") === "on" || formData.get("isFeatured") === "true",
    isVertical: formData.get("isVertical") === "on" || formData.get("isVertical") === "true",
    thumbnailUrl: str(formData, "thumbnailUrl") || null,
    durationSeconds: Number.isFinite(duration) && duration > 0 ? duration : null,
  };
}

function validateVideo(data: ReturnType<typeof readVideoForm>): string | null {
  if (!data.title) return "Judul video wajib diisi.";
  if (!data.url) return "Unggah video atau isi link YouTube.";
  if (!isValidMediaUrl(data.url)) return "Link video tidak valid.";
  if (data.thumbnailUrl && !isValidMediaUrl(data.thumbnailUrl)) return "Link thumbnail tidak valid.";
  return null;
}

export async function addVideoAction(formData: FormData): Promise<ActionResult> {
  await verifyAdmin();
  const data = readVideoForm(formData);
  const error = validateVideo(data);
  if (error) return { ok: false, error };

  await prisma.video.create({
    data: { id: `vid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`, ...data },
  });
  revalidateContent();
  return { ok: true };
}

export async function updateVideoAction(id: string, formData: FormData): Promise<ActionResult> {
  await verifyAdmin();
  const data = readVideoForm(formData);
  const error = validateVideo(data);
  if (error) return { ok: false, error };

  await prisma.video.update({ where: { id }, data });
  revalidateContent();
  return { ok: true };
}

export async function setVideoFeaturedAction(id: string, isFeatured: boolean): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.video.update({ where: { id }, data: { isFeatured } });
  revalidateContent();
  return { ok: true };
}

export async function deleteVideoAction(id: string): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.video.delete({ where: { id } });
  revalidateContent();
  return { ok: true };
}

/* ----------------------------- KATEGORI ----------------------------- */

export async function createCategoryAction(name: string): Promise<ActionResult> {
  await verifyAdmin();
  const clean = name.trim();
  if (!clean) return { ok: false, error: "Nama kategori wajib diisi." };
  try {
    await prisma.category.create({ data: { name: clean } });
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, error: "Kategori dengan nama itu sudah ada." };
    throw e;
  }
  revalidateContent();
  return { ok: true };
}

export async function renameCategoryAction(id: string, name: string): Promise<ActionResult> {
  await verifyAdmin();
  const clean = name.trim();
  if (!clean) return { ok: false, error: "Nama kategori wajib diisi." };
  try {
    await prisma.category.update({ where: { id }, data: { name: clean } });
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, error: "Kategori dengan nama itu sudah ada." };
    throw e;
  }
  revalidateContent();
  return { ok: true };
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  await verifyAdmin();
  // Lepaskan video dari kategori ini dulu agar tidak gagal karena relasi.
  await prisma.$transaction([
    prisma.video.updateMany({ where: { categoryId: id }, data: { categoryId: null } }),
    prisma.category.delete({ where: { id } }),
  ]);
  revalidateContent();
  return { ok: true };
}

/* ------------------------------- MEMBER ------------------------------ */

export async function createUserAction(formData: FormData): Promise<ActionResult> {
  await verifyAdmin();

  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase() || null;
  const phone = str(formData, "phone") || null;
  const password = (formData.get("password") as string | null) ?? "";
  const role = formData.get("role") === "ADMIN" ? "ADMIN" : "USER";

  if (!name) return { ok: false, error: "Nama wajib diisi." };
  if (!email && !phone) return { ok: false, error: "Isi email atau nomor telepon untuk login." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Format email tidak valid." };
  if (password && password.length < 6) return { ok: false, error: "Password minimal 6 karakter." };
  if (!password && !email) return { ok: false, error: "Tanpa email, isi password awal untuk member." };

  let user: { id: string; password: string | null };
  try {
    user = await prisma.user.create({
      data: {
        id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name,
        email,
        phone,
        password: password ? await bcrypt.hash(password, 10) : null,
        role,
      },
      select: { id: true, password: true },
    });
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, error: "Email atau nomor telepon sudah terdaftar." };
    throw e;
  }

  // Email sambutan berisi link atur password (password tidak pernah dikirim lewat email).
  if (email) {
    const token = passwordResetToken(user, 72 * 60 * 60 * 1000);
    await sendPasswordLinkEmail(email, { name, url: passwordResetUrl(token), welcome: true, validFor: "3 hari" });
  }

  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Buat link atur password untuk member (berlaku 3 hari). Dikirim lewat email bila ada; link selalu dikembalikan agar bisa dibagikan via WA. */
export async function createPasswordLinkAction(id: string, sendEmail: boolean): Promise<{ ok: true; url: string; emailed: boolean } | { ok: false; error: string }> {
  await verifyAdmin();
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, password: true } });
  if (!user) return { ok: false, error: "Member tidak ditemukan." };
  const url = passwordResetUrl(passwordResetToken(user, 72 * 60 * 60 * 1000));
  let emailed = false;
  if (sendEmail && user.email) {
    emailed = (await sendPasswordLinkEmail(user.email, { name: user.name, url, validFor: "3 hari" })).success;
  }
  return { ok: true, url, emailed };
}

export async function setUserRoleAction(id: string, role: "USER" | "ADMIN"): Promise<ActionResult> {
  const session = await verifyAdmin();
  if (session.user.id === id) return { ok: false, error: "Tidak bisa mengubah role akun sendiri." };
  await prisma.user.update({ where: { id }, data: { role } });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deleteUserAction(id: string): Promise<ActionResult> {
  const session = await verifyAdmin();
  if (session.user.id === id) return { ok: false, error: "Tidak bisa menghapus akun sendiri." };
  await prisma.user.delete({ where: { id } });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/* ------------------------------ KOMENTAR ----------------------------- */

export async function deleteCommentAdminAction(id: string): Promise<ActionResult> {
  await verifyAdmin();
  const comment = await prisma.comment.findUnique({ where: { id }, select: { videoId: true } });
  if (!comment) return { ok: false, error: "Komentar sudah dihapus." };
  // Balasan ikut terhapus (cascade parentId) — hapus anak dulu bila relasi tidak cascade.
  await prisma.comment.deleteMany({ where: { parentId: id } });
  await prisma.comment.delete({ where: { id } });
  revalidatePath("/admin/komentar");
  revalidatePath(`/dashboard/videos/${comment.videoId}`);
  return { ok: true };
}

/* ------------------------------- ARTIKEL ----------------------------- */

function readArticleForm(formData: FormData) {
  return {
    title: str(formData, "title"),
    content: (formData.get("content") as string | null) ?? "",
    coverImage: str(formData, "coverImage"),
    tag: str(formData, "tag") || "Artikel",
    excerpt: str(formData, "excerpt"),
    isFeatured: formData.get("isFeatured") === "on" || formData.get("isFeatured") === "true",
  };
}

function validateArticle(data: ReturnType<typeof readArticleForm>): string | null {
  if (!data.title) return "Judul artikel wajib diisi.";
  if (!data.coverImage) return "Unggah gambar cover terlebih dahulu.";
  if (!data.content.trim()) return "Isi artikel masih kosong.";
  return null;
}

export async function addArticleAction(formData: FormData): Promise<ActionResult> {
  await verifyAdmin();
  const data = readArticleForm(formData);
  const error = validateArticle(data);
  if (error) return { ok: false, error };

  const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
  await prisma.article.create({
    data: { ...data, slug: `${slug}-${Math.random().toString(36).substring(2, 6)}` },
  });
  revalidateContent();
  return { ok: true };
}

export async function updateArticleAction(id: string, formData: FormData): Promise<ActionResult> {
  await verifyAdmin();
  const data = readArticleForm(formData);
  const error = validateArticle(data);
  if (error) return { ok: false, error };

  await prisma.article.update({ where: { id }, data });
  revalidateContent();
  return { ok: true };
}

export async function setArticleFeaturedAction(id: string, isFeatured: boolean): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.article.update({ where: { id }, data: { isFeatured } });
  revalidateContent();
  return { ok: true };
}

export async function deleteArticleAction(id: string): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.article.delete({ where: { id } });
  revalidateContent();
  return { ok: true };
}

/* ---------------------------- LANDING PAGE --------------------------- */

export async function saveLandingAction(payload: {
  texts: Partial<Record<LandingTextKey, string>>;
  sections: LandingSections;
}): Promise<ActionResult> {
  await verifyAdmin();

  const texts: Partial<Record<LandingTextKey, string>> = {};
  for (const key of LANDING_TEXT_KEYS) {
    const v = payload.texts?.[key];
    if (typeof v === "string") texts[key] = v.trim();
  }
  if (texts.whatsappUrl && resolveWhatsappUrl(texts.whatsappUrl) !== texts.whatsappUrl) {
    return { ok: false, error: "Link WhatsApp harus berisi nomor, mis. https://wa.me/6281234567890" };
  }

  // Normalisasi bentuk data agar selalu sesuai struktur yang dipakai landing page.
  const sections = resolveSections(payload.sections);

  await prisma.landingPage.upsert({
    where: { id: "default" },
    update: { ...texts, sections },
    create: { id: "default", ...texts, sections },
  });

  // Kontak & link sosial juga tampil di footer, toko, halaman kontak & kebijakan.
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resetLandingSectionsAction(): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.$executeRaw`UPDATE "LandingPage" SET "sections" = NULL WHERE id = 'default'`;
  // Kontak & link sosial juga tampil di footer, toko, halaman kontak & kebijakan.
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ------------------------------ BROADCAST ---------------------------- */

export async function sendBroadcastAction(subject: string, htmlBody: string) {
  await verifyAdmin();

  const validationResult = BroadcastSchema.safeParse({ subject, htmlBody });
  if (!validationResult.success) {
    throw new Error(validationResult.error.issues[0].message);
  }

  const { subject: cleanSubject, htmlBody: cleanHtmlBody } = validationResult.data;

  const users = await prisma.user.findMany({
    where: { acceptsMarketing: true, email: { not: null } },
    select: { id: true, email: true },
  });

  if (users.length === 0) {
    return { success: true, count: 0, succeeded: 0, failed: 0, message: "Tidak ada penerima yang terdaftar untuk menerima promosi." };
  }

  // Kirim bertahap (5 email sekaligus, jeda singkat) supaya tidak kena batas Gmail SMTP.
  // Tiap email punya link berhenti langganan pribadi + header List-Unsubscribe.
  let succeeded = 0;
  for (let i = 0; i < users.length; i += 5) {
    const batch = users.slice(i, i + 5);
    const results = await Promise.allSettled(
      batch.map((u) => {
        const unsub = promoUnsubscribeUrl(u.id);
        return sendMail(u.email!, cleanSubject, promoEmail(cleanSubject, cleanHtmlBody, unsub), {
          fromName: "Cleanova",
          headers: { "List-Unsubscribe": `<${unsub}>` },
        });
      })
    );
    succeeded += results.filter((r) => r.status === "fulfilled" && r.value.success).length;
    if (i + 5 < users.length) await new Promise((r) => setTimeout(r, 1200));
  }

  return { success: true, count: users.length, succeeded, failed: users.length - succeeded };
}
