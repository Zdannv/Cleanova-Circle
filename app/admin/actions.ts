"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import prisma from "../../lib/prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { sendConfirmationEmail } from "../../lib/mailer";
import { sendMail } from "../../lib/mail";
import { BroadcastSchema } from "../../lib/validations";
import { LANDING_TEXT_KEYS, resolveSections, type LandingSections, type LandingTextKey } from "../../lib/landing";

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
  if (password.length < 6) return { ok: false, error: "Password minimal 6 karakter." };

  try {
    await prisma.user.create({
      data: {
        id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name,
        email,
        phone,
        password: await bcrypt.hash(password, 10),
        role,
      },
    });
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, error: "Email atau nomor telepon sudah terdaftar." };
    throw e;
  }

  // Kirim email berisi detail login (opsional, jika email diisi).
  if (email) {
    try {
      await sendConfirmationEmail({ name, email, phone: phone ?? "", password });
    } catch {
      /* email gagal tidak membatalkan pembuatan akun */
    }
  }

  revalidatePath("/admin", "layout");
  return { ok: true };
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
  if (texts.whatsappUrl && !/^https?:\/\//i.test(texts.whatsappUrl)) {
    return { ok: false, error: "Link WhatsApp harus diawali https://" };
  }

  // Normalisasi bentuk data agar selalu sesuai struktur yang dipakai landing page.
  const sections = resolveSections(payload.sections);

  await prisma.landingPage.upsert({
    where: { id: "default" },
    update: { ...texts, sections },
    create: { id: "default", ...texts, sections },
  });

  revalidatePath("/");
  revalidatePath("/admin/landing");
  return { ok: true };
}

export async function resetLandingSectionsAction(): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.$executeRaw`UPDATE "LandingPage" SET "sections" = NULL WHERE id = 'default'`;
  revalidatePath("/");
  revalidatePath("/admin/landing");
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
    select: { email: true },
  });

  const emails = users.map((u) => u.email).filter(Boolean) as string[];

  if (emails.length === 0) {
    return { success: true, count: 0, succeeded: 0, failed: 0, message: "Tidak ada penerima yang terdaftar untuk menerima promosi." };
  }

  const results = await Promise.allSettled(emails.map((email) => sendMail(email, cleanSubject, cleanHtmlBody)));
  const succeeded = results.filter((r) => r.status === "fulfilled" && (r.value as { success?: boolean }).success).length;

  return { success: true, count: emails.length, succeeded, failed: emails.length - succeeded };
}
