"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import AuthShell from "../../components/AuthShell";
import { registerUserAction } from "./actions";
import PasswordInput from "../components/PasswordInput";
import { toast } from "sonner";

export default function RegisterClient({ next = "/dashboard" }: { next?: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptsMarketing, setAcceptsMarketing] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) return toast.error("Nama wajib diisi.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return toast.error("Format email tidak valid.");
    if (password.length < 6) return toast.error("Password minimal 6 karakter.");
    if (password !== confirmPassword) return toast.error("Konfirmasi password tidak cocok.");

    setLoading(true);
    try {
      const result = await registerUserAction({
        name: name.trim(),
        email: email.trim(),
        password,
        acceptsMarketing,
      });

      if (!result.success) {
        toast.error(result.error);
        setLoading(false);
        return;
      }

      // Sukses → langsung masuk, tidak perlu login ulang.
      const login = await signIn("credentials", { redirect: false, phone: email.trim().toLowerCase(), password });
      if (login?.ok) {
        toast.success("Akun dibuat. Selamat datang di Cleanova Circle!");
        window.location.href = next;
        return;
      }
      window.location.href = "/login?registered=1";
    } catch {
      toast.error("Terjadi kesalahan. Coba lagi nanti.");
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Buat akun"
      accent="gratis."
      subtitle="Gabung Cleanova Circle dan dapatkan akses tips, promo, dan penawaran menarik."
    >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Nama Lengkap</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:ring-2 focus:ring-plum/40 focus:border-transparent transition-all"
              placeholder="Nama Anda"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:ring-2 focus:ring-plum/40 focus:border-transparent transition-all"
              placeholder="email@anda.com"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Password</label>
            <PasswordInput
              value={password}
              onChange={setPassword}
              placeholder="Minimal 6 karakter"
              required
              autoComplete="new-password"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Konfirmasi Password</label>
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Ulangi password Anda"
              required
              autoComplete="new-password"
            />
          </div>

          <label className="flex items-start gap-3 cursor-pointer select-none rounded-xl bg-lavender-soft/60 dark:bg-stone-900 border border-lavender/40 dark:border-stone-800 px-4 py-3">
            <input
              type="checkbox"
              checked={acceptsMarketing}
              onChange={(e) => setAcceptsMarketing(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-stone-300 accent-plum flex-shrink-0"
            />
            <span className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Kirimi saya promo, tips perawatan, dan penawaran dari Cleanova (opsional — bisa berhenti kapan saja).
            </span>
          </label>

          <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            Dengan mendaftar, kamu menyetujui{" "}
            <Link href="/kebijakan/syarat" className="font-medium text-ink underline underline-offset-2 dark:text-white">Syarat &amp; Ketentuan</Link> dan{" "}
            <Link href="/kebijakan/privasi" className="font-medium text-ink underline underline-offset-2 dark:text-white">Kebijakan Privasi</Link> Cleanova.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 px-4 rounded-full bg-ink hover:bg-plum focus:outline-none focus-visible:ring-4 focus-visible:ring-lavender text-white font-semibold transition-colors active:scale-[0.98] duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center dark:bg-white dark:text-ink dark:hover:bg-lavender"
          >
            {loading ? (
              <span className="flex items-center gap-3">
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Mendaftar...
              </span>
            ) : (
              "Daftar Sekarang"
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-stone-500 dark:text-stone-400">
          Sudah punya akun?{" "}
          <Link href={next !== "/dashboard" ? `/login?callbackUrl=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-ink underline underline-offset-4 decoration-stone-300 hover:decoration-ink dark:text-white">
            Masuk di sini
          </Link>
        </p>
    </AuthShell>
  );
}
