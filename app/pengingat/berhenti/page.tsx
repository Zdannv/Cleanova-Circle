import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "../../../lib/prisma";
import { verifyUnsubscribeToken } from "../../../lib/care-mail";
import Wordmark from "../../../components/Wordmark";

export const metadata: Metadata = { title: "Berhenti pengingat · Cleanova Circle", robots: { index: false } };

async function stopReminders(formData: FormData) {
  "use server";
  const u = String(formData.get("u") ?? "");
  const t = String(formData.get("t") ?? "");
  if (!verifyUnsubscribeToken(u, t)) redirect("/pengingat/berhenti?status=invalid");
  await prisma.jewelryItem.updateMany({ where: { userId: u }, data: { remindersOn: false } });
  redirect("/pengingat/berhenti?status=done");
}

export default async function StopRemindersPage({ searchParams }: { searchParams: Promise<{ u?: string; t?: string; status?: string }> }) {
  const { u = "", t = "", status } = await searchParams;
  const valid = status === "done" || verifyUnsubscribeToken(u, t);

  let title = "Berhenti menerima pengingat?";
  let text = "Kami tidak akan mengirim email pengingat rawat perhiasan lagi. Kamu bisa menyalakannya kembali kapan saja dari Lemari Perhiasan.";
  if (status === "done") {
    title = "Pengingat dimatikan";
    text = "Kamu tidak akan menerima email pengingat rawat lagi. Nyalakan kembali per perhiasan lewat ikon lonceng di Lemari Perhiasan.";
  } else if (!valid) {
    title = "Tautan tidak valid";
    text = "Tautan ini sudah kedaluwarsa atau tidak lengkap. Matikan pengingat langsung dari Lemari Perhiasan setelah masuk ke akunmu.";
  }

  return (
    <main className="grid min-h-svh place-items-center bg-mist px-4 py-16 font-sans text-ink">
      <div className="w-full max-w-md rounded-[2rem] border border-stone-200/80 bg-white p-8 text-center shadow-xl shadow-plum/5 sm:p-10">
        <Link href="/" className="inline-block text-plum">
          <Wordmark className="text-[15px]" suffix="Circle" />
        </Link>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 leading-relaxed text-stone-500">{text}</p>
        {status !== "done" && valid ? (
          <form action={stopReminders} className="mt-8 flex flex-col gap-2">
            <input type="hidden" name="u" value={u} />
            <input type="hidden" name="t" value={t} />
            <button type="submit" className="rounded-full bg-ink py-3.5 text-sm font-semibold text-white hover:bg-plum">Ya, matikan semua pengingat</button>
            <Link href="/dashboard/lemari" className="rounded-full py-3 text-sm font-semibold text-stone-500 hover:text-ink">Atur per perhiasan saja</Link>
          </form>
        ) : (
          <Link href="/dashboard/lemari" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white hover:bg-plum">Buka Lemari Perhiasan</Link>
        )}
      </div>
    </main>
  );
}
