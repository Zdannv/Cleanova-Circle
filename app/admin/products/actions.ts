"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { revalidatePath } from "next/cache";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "produk"
  );
}

function toInt(v: FormDataEntryValue | null): number | null {
  if (v === null || String(v).trim() === "") return null;
  const n = parseInt(String(v).replace(/[^\d-]/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

const isUrl = (u: string) => /^https?:\/\//i.test(u) || u.startsWith("/");

function readProduct(formData: FormData) {
  const str = (k: string) => ((formData.get(k) as string | null) ?? "").trim();
  let gallery: string[] = [];
  try {
    const parsed = JSON.parse(str("gallery") || "[]");
    if (Array.isArray(parsed)) gallery = parsed.filter((g): g is string => typeof g === "string" && isUrl(g)).slice(0, 8);
  } catch {
    gallery = [];
  }
  const ratingRaw = parseFloat(str("rating").replace(",", "."));
  return {
    name: str("name"),
    description: str("description"),
    imageUrl: str("imageUrl"),
    price: toInt(formData.get("price")) ?? 0,
    compareAtPrice: toInt(formData.get("compareAtPrice")),
    stock: toInt(formData.get("stock")) ?? 0,
    weight: toInt(formData.get("weight")) ?? 500,
    category: str("category") || "Pembersih",
    highlights: str("highlights").split(",").map((h) => h.trim()).filter(Boolean).slice(0, 6),
    gallery,
    soldCount: Math.max(0, toInt(formData.get("soldCount")) ?? 0),
    rating: Number.isFinite(ratingRaw) ? Math.min(5, Math.max(0, Math.round(ratingRaw * 10) / 10)) : null,
    isActive: formData.get("isActive") === "on" || formData.get("isActive") === "true",
  };
}

function validate(d: ReturnType<typeof readProduct>): string | null {
  if (!d.name) return "Nama produk wajib diisi.";
  if (!d.imageUrl) return "Foto utama produk wajib diunggah.";
  if (!isUrl(d.imageUrl)) return "Link foto tidak valid.";
  if (d.price <= 0) return "Harga harus lebih dari 0.";
  if (d.compareAtPrice !== null && d.compareAtPrice <= d.price) return "Harga coret harus lebih besar dari harga jual (atau kosongkan).";
  if (d.stock < 0) return "Stok tidak boleh negatif.";
  if (d.weight <= 0) return "Berat harus lebih dari 0 gram.";
  return null;
}

function revalidateShop() {
  revalidatePath("/admin/products");
  revalidatePath("/shop", "layout");
  revalidatePath("/");
}

export async function addProductAction(formData: FormData): Promise<ActionResult> {
  await verifyAdmin();
  const data = readProduct(formData);
  const error = validate(data);
  if (error) return { ok: false, error };

  await prisma.product.create({
    data: { ...data, slug: `${slugify(data.name)}-${Math.random().toString(36).slice(2, 6)}` },
  });
  revalidateShop();
  return { ok: true };
}

export async function updateProductAction(id: string, formData: FormData): Promise<ActionResult> {
  await verifyAdmin();
  const data = readProduct(formData);
  const error = validate(data);
  if (error) return { ok: false, error };

  await prisma.product.update({ where: { id }, data });
  revalidateShop();
  return { ok: true };
}

export async function setProductActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  await verifyAdmin();
  await prisma.product.update({ where: { id }, data: { isActive } });
  revalidateShop();
  return { ok: true };
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  await verifyAdmin();

  // Produk yang pernah dipesan hanya dinonaktifkan supaya riwayat pesanan tetap utuh.
  const used = await prisma.orderItem.findFirst({ where: { productId: id }, select: { id: true } });
  if (used) {
    await prisma.product.update({ where: { id }, data: { isActive: false, stock: 0 } });
  } else {
    await prisma.product.delete({ where: { id } });
  }
  revalidateShop();
  return { ok: true };
}
