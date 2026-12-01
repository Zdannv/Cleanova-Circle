"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { toast } from "sonner";
import { setMarketingAction, updateProfileAction } from "./actions";
import PasswordInput from "../../components/PasswordInput";
import type { Badge } from "../../../lib/badges";
import { BadgeGrid } from "../components/BadgeMedal";

type UserData = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  avatar: string | null;
  acceptsMarketing: boolean;
  hasPassword: boolean;
};

const inputCls =
  "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-ink placeholder:text-stone-400 focus:border-lavender focus:outline-none focus:ring-4 focus:ring-lavender/40 dark:border-stone-700 dark:bg-stone-900 dark:text-white";

export default function ProfileClient({ user, avatars, isAdmin = false, orderCount = 0, badges = [] }: { user: UserData; avatars: string[]; isAdmin?: boolean; orderCount?: number; badges?: Badge[] }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { update: updateSession } = useSession();
  const [avatar, setAvatar] = useState(user.avatar || "1.png");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [marketing, setMarketing] = useState(user.acceptsMarketing);
  const [marketingPending, startMarketing] = useTransition();

  const toggleMarketing = () => {
    const next = !marketing;
    setMarketing(next);
    startMarketing(async () => {
      try {
        await setMarketingAction(next);
        toast.success(next ? "Kamu akan menerima email promo & tips." : "Email promo dimatikan.");
      } catch {
        setMarketing(!next);
        toast.error("Gagal menyimpan. Coba lagi.");
      }
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("avatar", avatar);
    formData.set("password", password);
    formData.set("currentPassword", currentPassword);
    if (password && password.length < 6) {
      toast.error("Password baru minimal 6 karakter.");
      return;
    }
    if (password && user.hasPassword && !currentPassword) {
      toast.error("Isi password saat ini untuk mengganti password.");
      return;
    }
    startTransition(async () => {
      try {
        await updateProfileAction(formData);
        await updateSession({ name: formData.get("name"), avatar });
        setPassword("");
        setCurrentPassword("");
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
        <p className="eyebrow text-plum dark:text-lavender">Akun</p>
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

      {badges.length > 0 && (
        <section id="lencana" className="scroll-mt-24">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight">
              Lencana <span className="font-serif font-normal italic text-plum dark:text-lavender">perawatan</span>
            </h2>
            <p className="text-sm text-stone-500">{badges.filter((b) => b.earned).length}/{badges.length} didapat</p>
          </div>
          <BadgeGrid badges={badges} />
        </section>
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
          {password && user.hasPassword && (
            <div className="space-y-1.5 animate-rise [animation-duration:300ms]">
              <label className="text-sm font-medium text-stone-700 dark:text-stone-300">Password saat ini</label>
              <PasswordInput value={currentPassword} onChange={setCurrentPassword} placeholder="Untuk konfirmasi" required autoComplete="current-password" />
              <p className="text-xs text-stone-400">
                Lupa?{" "}
                <Link href="/lupa-password" className="font-medium text-plum underline underline-offset-2 dark:text-lavender">Atur ulang lewat email</Link>
              </p>
            </div>
          )}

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

      <section className="grid gap-4 sm:grid-cols-2">
        <Link href="/shop/pesanan" className="group flex items-center gap-4 rounded-3xl border border-stone-200/80 bg-white p-5 transition-colors hover:border-plum/40 dark:border-stone-800 dark:bg-stone-900">
          <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-2xl bg-lavender-soft text-plum dark:bg-stone-800 dark:text-lavender">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Pesanan saya</span>
            <span className="block text-sm text-stone-500">{orderCount > 0 ? `${orderCount} pesanan · lacak status & resi` : "Belum ada pesanan"}</span>
          </span>
          <svg className="h-5 w-5 text-stone-400 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
          </svg>
        </Link>

        <div className="flex items-center gap-4 rounded-3xl border border-stone-200/80 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Email promo &amp; tips</span>
            <span className="block text-sm text-stone-500">{user.email ? "Kabar produk baru, promo, dan tips perawatan." : "Tambahkan email lewat admin untuk menerima kabar."}</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={marketing}
            aria-label="Terima email promo dan tips"
            disabled={marketingPending || !user.email}
            onClick={toggleMarketing}
            className={`relative h-7 w-12 flex-shrink-0 rounded-full transition-colors disabled:opacity-50 ${marketing ? "bg-plum dark:bg-lavender" : "bg-stone-300 dark:bg-stone-700"}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${marketing ? "left-6" : "left-1"}`} />
          </button>
        </div>
      </section>
    </div>
  );
}
