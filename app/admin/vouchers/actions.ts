"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { normalizeVoucherCode } from "../../../lib/voucher";

type Result = { ok: true } | { ok: false; error: string };

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") throw new Error("Unauthorized");
}

export type VoucherInput = {
  code: string;
  description: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  quota: number | null;
  membersOnly: boolean;
  autoApply: boolean;
  startsAt: string | null; // YYYY-MM-DD
  endsAt: string | null; // YYYY-MM-DD
  isActive: boolean;
};

const int = (n: unknown) => (Number.isFinite(Number(n)) ? Math.floor(Number(n)) : NaN);
// Tanggal dari form dianggap WIB: mulai 00:00, berakhir 23:59.
const day = (d: string | null, end: boolean) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T${end ? "23:59:59" : "00:00:00"}+07:00`) : null);

function validate(input: VoucherInput) {
  const code = normalizeVoucherCode(input.code);
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) return { error: "Kode 3–24 karakter: huruf, angka, - atau _." } as const;
  const value = int(input.value);
  if (input.type === "PERCENT" && !(value >= 1 && value <= 100)) return { error: "Persen diskon harus 1–100." } as const;
  if (input.type === "FIXED" && !(value >= 1000)) return { error: "Potongan minimal Rp1.000." } as const;
  const minSpend = Math.max(0, int(input.minSpend) || 0);
  const maxDiscount = input.maxDiscount ? Math.max(0, int(input.maxDiscount)) || null : null;
  const quota = input.quota ? Math.max(1, int(input.quota)) || null : null;
  const startsAt = day(input.startsAt, false);
  const endsAt = day(input.endsAt, true);
  if (startsAt && endsAt && endsAt < startsAt) return { error: "Tanggal berakhir harus setelah tanggal mulai." } as const;
  return {
    data: {
      code,
      description: input.description.trim().slice(0, 140),
      type: input.type,
      value,
      minSpend,
      maxDiscount: input.type === "PERCENT" ? maxDiscount : null,
      quota,
      membersOnly: !!input.membersOnly,
      autoApply: !!input.autoApply,
      startsAt,
      endsAt,
      isActive: !!input.isActive,
    },
  } as const;
}

const isUnique = (e: unknown) => (e as { code?: string })?.code === "P2002";

export async function saveVoucherAction(id: string | null, input: VoucherInput): Promise<Result> {
  await verifyAdmin();
  const v = validate(input);
  if ("error" in v) return { ok: false, error: v.error ?? "Data tidak valid." };
  try {
    if (id) await prisma.voucher.update({ where: { id }, data: v.data });
    else await prisma.voucher.create({ data: v.data });
  } catch (e) {
    if (isUnique(e)) return { ok: false, error: "Kode voucher sudah dipakai." };
    throw e;
  }
  revalidatePath("/admin/vouchers");
  return { ok: true };
}

export async function setVoucherActiveAction(id: string, isActive: boolean): Promise<Result> {
  await verifyAdmin();
  await prisma.voucher.update({ where: { id }, data: { isActive } });
  revalidatePath("/admin/vouchers");
  return { ok: true };
}

export async function deleteVoucherAction(id: string): Promise<Result> {
  await verifyAdmin();
  await prisma.voucher.delete({ where: { id } });
  revalidatePath("/admin/vouchers");
  return { ok: true };
}
