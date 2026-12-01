"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { requestPasswordResetAction } from "./actions";
import { authInputCls, AuthSubmit } from "../components/AuthFields";

export default function ForgotForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await requestPasswordResetAction(email).catch(() => ({ ok: false as const, error: "Terjadi kesalahan. Coba lagi." }));
    setLoading(false);
    if (!res.ok) return toast.error(res.error);
    setSentTo(email.trim().toLowerCase());
  };

  if (sentTo) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-lavender-soft text-plum dark:bg-stone-800 dark:text-lavender">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
          </svg>
        </span>
        <p className="mt-4 font-semibold text-ink dark:text-white">Cek kotak masukmu.</p>
        <p className="mt-1 text-sm leading-relaxed text-stone-500 dark:text-stone-400">
          Kalau <span className="font-medium text-ink dark:text-white">{sentTo}</span> terdaftar, link atur ulang password sudah kami kirim. Berlaku 1 jam — cek juga folder spam.
        </p>
        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          <Link href="/login" className="font-semibold text-plum underline underline-offset-4 dark:text-lavender">Kembali ke halaman masuk</Link>
          <button type="button" onClick={() => setSentTo(null)} className="text-stone-500 hover:text-ink dark:hover:text-white">Ganti email</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-1.5">
        <label htmlFor="forgot-email" className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Email</label>
        <input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={authInputCls} placeholder="email@anda.com" autoComplete="email" required />
      </div>
      <AuthSubmit loading={loading} label="Kirim link" loadingLabel="Mengirim…" />
      <p className="text-center text-sm text-stone-500 dark:text-stone-400">
        Akunmu hanya pakai nomor HP? Hubungi admin lewat{" "}
        <Link href="/kontak" className="font-semibold text-ink underline underline-offset-4 dark:text-white">halaman kontak</Link>.
      </p>
      <p className="text-center text-sm text-stone-500 dark:text-stone-400">
        Ingat password?{" "}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4 dark:text-white">Masuk</Link>
      </p>
    </form>
  );
}
