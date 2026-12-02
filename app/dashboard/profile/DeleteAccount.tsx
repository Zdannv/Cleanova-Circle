"use client";

import { useState, useTransition } from "react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import PasswordInput from "../../components/PasswordInput";
import { deleteOwnAccountAction } from "./actions";

export default function DeleteAccount({ hasOrders }: { hasOrders: boolean }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await deleteOwnAccountAction(password).catch(() => ({ ok: false as const, error: "Gagal menghapus akun. Coba lagi." }));
      if (!res.ok) return void toast.error(res.error);
      toast.success("Akunmu sudah dihapus.");
      await signOut({ callbackUrl: "/" });
    });
  };

  return (
    <section className="rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="font-semibold">Hapus akun</h2>
          <p className="mt-1 text-sm text-stone-500">Menghapus akun dan semua data Circle-mu secara permanen.</p>
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-rose-200 px-5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50">
            Hapus akun saya
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="mt-5 space-y-5 border-t border-stone-100 pt-5 animate-rise [animation-duration:300ms]">
          <div className="grid gap-4 text-sm leading-relaxed sm:grid-cols-2">
            <div className="rounded-2xl bg-rose-50 p-4 text-rose-900">
              <p className="font-semibold">Dihapus dan tidak bisa dikembalikan</p>
              <p className="mt-1 text-rose-800">Lemari Perhiasan, postingan Galeri, ulasan, komentar, catatan, progres video, lencana, dan semua fotonya.</p>
            </div>
            <div className="rounded-2xl bg-mist p-4">
              <p className="font-semibold">Tetap disimpan</p>
              <p className="mt-1 text-stone-600">
                Catatan pesanan, untuk pembukuan dan garansi.{hasOrders ? " Pesananmu masih bisa dilacak dengan nomor pesanan dan email." : ""}
              </p>
            </div>
          </div>
          <div className="max-w-sm space-y-1.5">
            <label htmlFor="delete-password" className="block text-sm font-medium text-stone-700">Masukkan password untuk konfirmasi</label>
            <PasswordInput id="delete-password" value={password} onChange={setPassword} placeholder="Password akunmu" required autoComplete="current-password" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending || !password} className="rounded-full bg-rose-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-40">
              {pending ? "Menghapus…" : "Hapus akun permanen"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setPassword("");
              }}
              className="rounded-full px-5 py-3 text-sm font-semibold text-stone-500 hover:text-ink"
            >
              Batal
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
