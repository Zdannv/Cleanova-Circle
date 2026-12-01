import type { Metadata } from "next";
import Link from "next/link";
import prisma from "../../lib/prisma";
import AuthShell from "../../components/AuthShell";
import { parsePasswordResetToken, verifyPasswordResetToken } from "../../lib/sign";
import ResetForm from "./ResetForm";

export const metadata: Metadata = { title: "Buat password baru · Cleanova Circle", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const parsed = parsePasswordResetToken(token);
  const user = parsed ? await prisma.user.findUnique({ where: { id: parsed.userId }, select: { id: true, name: true, password: true } }) : null;
  // eslint-disable-next-line react-hooks/purity -- dihitung sekali per request di server
  const valid = !!user && verifyPasswordResetToken(token, user, Date.now());

  if (!valid) {
    return (
      <AuthShell title="Link" accent="kedaluwarsa." subtitle="Link ini sudah tidak berlaku — mungkin lebih dari 1 jam atau sudah dipakai.">
        <Link href="/lupa-password" className="flex w-full items-center justify-center rounded-full bg-ink px-4 py-4 font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">
          Minta link baru
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Password" accent="baru." subtitle={`Halo ${user.name.split(" ")[0]}, buat password baru untuk akunmu.`}>
      <ResetForm token={token} />
    </AuthShell>
  );
}
