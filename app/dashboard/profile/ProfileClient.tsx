"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { toast } from "sonner";
import { updateProfileAction } from "./actions";
import PasswordInput from "../../components/PasswordInput";

type UserData = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  avatar: string | null;
};

const inputCls =
  "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-ink placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60 dark:border-stone-700 dark:bg-stone-900 dark:text-white";

export default function ProfileClient({ user, avatars, isAdmin = false }: { user: UserData; avatars: string[]; isAdmin?: boolean }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { update: updateSession } = useSession();
  const [avatar, setAvatar] = useState(user.avatar || "1.png");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("avatar", avatar);
    formData.set("password", password);
    if (password && password.length < 6) {
      toast.error("Password baru minimal 6 karakter.");
      return;
    }
    startTransition(async () => {
      try {
        await updateProfileAction(formData);
        await updateSession({ name: formData.get("name"), avatar });
        setPassword("");
        toast.success("Profil tersimpan.");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Gagal memperbarui profil.");
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header>
        <p className="eyebrow text-amber-700 dark:text-amber-300">Akun</p>
        <h1 className="display mt-3 text-4xl sm:text-5xl">
          Profil <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">saya.</span>
        </h1>
      </header>

      {isAdmin && (
        <Link href="/admin" className="group flex items-center gap-4 rounded-3xl bg-plum p-5 text-white sm:p-6">
          <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-white/15">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Admin Panel</span>
            <span className="block text-sm text-white/70">Kelola video, artikel, member, landing page, dan toko.</span>
          </span>
          <svg className="h-5 w-5 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
          </svg>
        </Link>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-3xl border border-stone-200/80 bg-white p-6 dark:border-stone-800 dark:bg-stone-900 lg:col-span-2">
          <h2 className="font-semibold">Avatar</h2>
          <div className="mt-5 flex justify-center">
            <span className="relative block h-28 w-28 overflow-hidden rounded-full bg-lavender-soft ring-4 ring-lavender dark:bg-stone-800">
              <Image src={`/avatar/${avatar}`} alt="Avatar terpilih" fill sizes="112px" className="object-contain p-2" />
            </span>
          </div>
          <div className="mt-6 grid grid-cols-4 gap-2.5" role="radiogroup" aria-label="Pilih avatar">
            {avatars.map((file) => (
              <button
                key={file}
                type="button"
                role="radio"
                aria-checked={avatar === file}
                aria-label={`Avatar ${file.replace(".png", "")}`}
                onClick={() => setAvatar(file)}
                className={`relative aspect-square overflow-hidden rounded-full bg-mist transition-all dark:bg-stone-800 ${
                  avatar === file ? "ring-2 ring-plum ring-offset-2 dark:ring-lavender dark:ring-offset-stone-900" : "opacity-80 hover:opacity-100"
                }`}
              >
                <Image src={`/avatar/${file}`} alt="" fill sizes="64px" className="object-contain p-1" />
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-5 rounded-3xl border border-stone-200/80 bg-white p-6 dark:border-stone-800 dark:bg-stone-900 lg:col-span-3">
          <h2 className="font-semibold">Data akun</h2>
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-sm font-medium text-stone-700 dark:text-stone-300">Nama</label>
            <input id="name" name="name" defaultValue={user.name} required className={inputCls} />
          </div>
          {user.email && (
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium text-stone-500">Email</label>
              <input id="email" defaultValue={user.email} disabled className={`${inputCls} cursor-not-allowed opacity-60`} />
            </div>
          )}
          {user.phone && (
            <div className="space-y-1.5">
              <label htmlFor="phone" className="text-sm font-medium text-stone-500">Nomor telepon (ID login)</label>
              <input id="phone" defaultValue={user.phone} disabled className={`${inputCls} cursor-not-allowed opacity-60`} />
              <p className="text-xs text-stone-400">Hubungi admin jika perlu mengubah nomor telepon.</p>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-stone-700 dark:text-stone-300">Password baru</label>
            <PasswordInput value={password} onChange={setPassword} placeholder="Kosongkan jika tidak diubah" autoComplete="new-password" />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="rounded-full px-5 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              Keluar dari akun
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-full bg-ink px-8 py-3 text-sm font-semibold text-white hover:bg-plum transition-colors disabled:opacity-50 dark:bg-white dark:text-ink"
            >
              {isPending ? "Menyimpan…" : "Simpan perubahan"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
