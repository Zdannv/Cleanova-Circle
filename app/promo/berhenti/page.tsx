import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "../../../lib/prisma";
import { verifyUnsubscribe } from "../../../lib/sign";
import Wordmark from "../../../components/Wordmark";

export const metadata: Metadata = { title: "Berhenti berlangganan · Cleanova", robots: { index: false } };

async function stopPromo(formData: FormData) {
  "use server";
  const u = String(formData.get("u") ?? "");
  const t = String(formData.get("t") ?? "");
  if (!verifyUnsubscribe("promo", u, t)) redirect("/promo/berhenti?status=invalid");
  await prisma.user.updateMany({ where: { id: u }, data: { acceptsMarketing: false } });
  redirect("/promo/berhenti?status=done");
}

export default async function StopPromoPage({ searchParams }: { searchParams: Promise<{ u?: string; t?: string; status?: string }> }) {
  const { u = "", t = "", status } = await searchParams;
  const valid = status === "done" || verifyUnsubscribe("promo", u, t);

  let title = "Berhenti menerima email promo?";
  let text = "Kamu tidak akan menerima email promo & kabar produk lagi. Email transaksi (invoice, resi) dan pengingat Lemari tetap dikirim.";
  if (status === "done") {
    title = "Kamu sudah berhenti berlangganan";
    text = "Email promo tidak akan dikirim lagi. Kalau berubah pikiran, nyalakan lagi dari halaman Profil di Cleanova Circle.";
  } else if (!valid) {
    title = "Tautan tidak valid";
    text = "Tautan ini tidak lengkap atau sudah diubah. Matikan email promo langsung dari halaman Profil setelah masuk.";
  }

  return (
    <main className="grid min-h-svh place-items-center bg-mist px-4 py-16 font-sans text-ink dark:bg-stone-950 dark:text-white">
      <div className="w-full max-w-md rounded-[2rem] border border-stone-200/80 bg-white p-8 text-center shadow-xl shadow-plum/5 sm:p-10 dark:border-stone-800 dark:bg-stone-900">
        <Link href="/" className="inline-block text-plum dark:text-lavender">
          <Wordmark className="text-[15px]" />
        </Link>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 leading-relaxed text-stone-500 dark:text-stone-400">{text}</p>
        {status !== "done" && valid ? (
          <form action={stopPromo} className="mt-8 flex flex-col gap-2">
            <input type="hidden" name="u" value={u} />
            <input type="hidden" name="t" value={t} />
            <button type="submit" className="rounded-full bg-ink py-3.5 text-sm font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">Ya, berhenti berlangganan</button>
            <Link href="/" className="rounded-full py-3 text-sm font-semibold text-stone-500 hover:text-ink dark:hover:text-white">Tetap berlangganan</Link>
          </form>
        ) : (
          <Link href="/dashboard/profile" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">Buka Profil</Link>
        )}
      </div>
    </main>
  );
}
