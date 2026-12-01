"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";

type Result = { ok: true } | { ok: false; error: string };

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") throw new Error("Unauthorized");
}

async function refresh(id: string) {
  const r = await prisma.productReview.findUnique({ where: { id }, select: { Product: { select: { slug: true } } } });
  revalidatePath("/admin/ulasan");
  if (r) revalidatePath(`/shop/${r.Product.slug}`);
}

export async function setReviewHiddenAction(id: string, hidden: boolean): Promise<Result> {
  await verifyAdmin();
  await prisma.productReview.update({ where: { id }, data: { status: hidden ? "HIDDEN" : "APPROVED" } });
  await refresh(id);
  return { ok: true };
}

export async function deleteReviewAction(id: string): Promise<Result> {
  await verifyAdmin();
  const r = await prisma.productReview.findUnique({ where: { id }, select: { Product: { select: { slug: true } } } });
  await prisma.productReview.delete({ where: { id } });
  revalidatePath("/admin/ulasan");
  if (r) revalidatePath(`/shop/${r.Product.slug}`);
  return { ok: true };
}
