import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "../../lib/prisma";
import { verifyEmailToken } from "../../lib/sign";
import Wordmark from "../../components/Wordmark";

export const metadata: Metadata = { title: "Verifikasi email · Cleanova Circle", robots: { index: false } };

async function findUser(u: string, t: string) {
  const user = u ? await prisma.user.findUnique({ where: { id: u }, select: { id: true, email: true, emailVerifiedAt: true } }) : null;
  return user?.email && verifyEmailToken(user.id, user.email, t) ? { ...user, email: user.email } : null;
}

async function confirmEmail(formData: FormData) {
  "use server";
  const user = await findUser(String(formData.get("u") ?? ""), String(formData.get("t") ?? ""));
  if (!user) redirect("/verifikasi-email?status=invalid");
  // Email ikut jadi syarat: bila diganti di antara cek dan simpan, email baru tidak ikut terverifikasi.
  await prisma.user.updateMany({ where: { id: user.id, email: user.email, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
  redirect("/verifikasi-email?status=done");
}

/** Konfirmasi lewat tombol, bukan saat link dibuka: pemindai email membuka link otomatis tanpa pemiliknya tahu. */
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ u?: string; t?: string; status?: string }> }) {
  const { u = "", t = "", status } = await searchParams;
  const user = status ? null : await findUser(u, t);
  const done = status === "done" || !!user?.emailVerifiedAt;

  const title = done ? "Email terverifikasi" : user ? "Verifikasi emailmu" : "Tautan tidak berlaku";
  const text = done
    ? "Terima kasih. Invoice, nomor resi, dan pengingat rawat akan dikirim ke email ini."
    : user
      ? "Konfirmasi bahwa email ini milikmu:"
      : "Tautan ini tidak lengkap, atau email akunmu sudah diganti. Minta tautan baru dari halaman Profil.";

  return (
    <main className="grid min-h-svh place-items-center bg-mist px-4 py-16 font-sans text-ink">
      <div className="w-full max-w-md rounded-[2rem] border border-stone-200/80 bg-white p-8 text-center shadow-xl shadow-plum/5 sm:p-10">
        <Link href="/" className="inline-block text-plum">
          <Wordmark className="text-[15px]" />
        </Link>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 leading-relaxed text-stone-500">{text}</p>
        {user && !done ? (
          <>
            <p className="mt-2 break-all font-semibold">{user.email}</p>
            <form action={confirmEmail} className="mt-8">
              <input type="hidden" name="u" value={u} />
              <input type="hidden" name="t" value={t} />
              <button type="submit" className="w-full rounded-full bg-ink py-3.5 text-sm font-semibold text-white hover:bg-plum">Ya, ini emailku</button>
            </form>
          </>
        ) : (
          <Link href={done ? "/dashboard" : "/dashboard/profile"} className="mt-8 inline-flex rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white hover:bg-plum">
            {done ? "Ke Cleanova Circle" : "Buka Profil"}
          </Link>
        )}
      </div>
    </main>
  );
}
