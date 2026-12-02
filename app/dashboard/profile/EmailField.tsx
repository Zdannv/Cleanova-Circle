"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import PasswordInput from "../../components/PasswordInput";
import VerifyEmailButton from "../components/VerifyEmailButton";
import { changeEmailAction } from "./actions";

/** Baris email di Profil: status verifikasi + ganti email. Sengaja bukan <form> karena berada di dalam form profil. */
export default function EmailField({ email, verified }: { email: string | null; verified: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [next, setNext] = useState("");
  const [password, setPassword] = useState("");
  const [pending, start] = useTransition();

  const close = () => {
    setEditing(false);
    setNext("");
    setPassword("");
  };

  const save = () =>
    start(async () => {
      const res = await changeEmailAction(next, password).catch(() => ({ ok: false as const, error: "Gagal menyimpan. Coba lagi." }));
      if (!res.ok) return void toast.error(res.error);
      toast.success(`Email disimpan. Buka link verifikasi yang kami kirim ke ${next.trim()}.`);
      close();
      router.refresh();
    });

  // Enter di kolom ini menyimpan email, bukan mengirim form profil.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    if (next && password && !pending) save();
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="email" className="text-sm font-medium text-stone-500">Email</label>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className="text-sm font-semibold text-plum hover:underline">
            {email ? "Ganti email" : "Tambah email"}
          </button>
        )}
      </div>
      <input id="email" key={email ?? ""} defaultValue={email ?? "Belum ada email"} disabled className="w-full cursor-not-allowed rounded-xl border border-stone-200 bg-white px-4 py-3 text-ink opacity-60" />

      {editing ? (
        <div onKeyDown={onKeyDown} className="!mt-3 space-y-4 rounded-2xl bg-mist p-4 animate-rise [animation-duration:300ms]">
          <div className="space-y-1.5">
            <label htmlFor="new-email" className="text-sm font-medium text-stone-700">Email baru</label>
            <input
              id="new-email"
              type="email"
              autoFocus
              autoComplete="email"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-ink placeholder:text-stone-400 focus:border-lavender focus:outline-none focus:ring-4 focus:ring-lavender/40"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="email-password" className="block text-sm font-medium text-stone-700">Password saat ini</label>
            <PasswordInput id="email-password" value={password} onChange={setPassword} placeholder="Untuk konfirmasi" autoComplete="current-password" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={save} disabled={pending || !next.trim() || !password} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-plum disabled:opacity-40">
              {pending ? "Menyimpan…" : "Simpan email"}
            </button>
            <button type="button" onClick={close} className="rounded-full px-4 py-2.5 text-sm font-semibold text-stone-500 hover:text-ink">Batal</button>
          </div>
        </div>
      ) : email ? (
        verified ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
            Terverifikasi
          </p>
        ) : (
          <p className="text-xs text-stone-500">
            Belum diverifikasi.{" "}
            <VerifyEmailButton className="font-semibold text-plum underline underline-offset-2 disabled:opacity-50" label="Kirim link verifikasi" />
          </p>
        )
      ) : null}
    </div>
  );
}
