"use server";

import { revalidatePath } from "next/cache";
import prisma from "../../../lib/prisma";
import { requireAdmin } from "../../../lib/auth-guards";

type Result = { ok: true } | { ok: false; error: string };

async function refresh(id: string) {
  const r = await prisma.productReview.findUnique({ where: { id }, select: { Product: { select: { slug: true } } } });
  revalidatePath("/admin/ulasan");
  if (r) revalidatePath(`/shop/${r.Product.slug}`);
}

export async function setReviewHiddenAction(id: string, hidden: boolean): Promise<Result> {
  await requireAdmin();
  await prisma.productReview.update({ where: { id }, data: { status: hidden ? "HIDDEN" : "APPROVED" } });
  await refresh(id);
  return { ok: true };
}

export async function deleteReviewAction(id: string): Promise<Result> {
  await requireAdmin();
  const r = await prisma.productReview.findUnique({ where: { id }, select: { Product: { select: { slug: true } } } });
  await prisma.productReview.delete({ where: { id } });
  revalidatePath("/admin/ulasan");
  if (r) revalidatePath(`/shop/${r.Product.slug}`);
  return { ok: true };
}
