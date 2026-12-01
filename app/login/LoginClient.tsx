"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import AuthShell from "../../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import { toast } from "sonner";

export default function LoginClient() {
  const searchParams = useSearchParams();
  const justRegistered = searchParams.get("registered") === "1";
  const justReset = searchParams.get("reset") === "1";
  const rawNext = searchParams.get("callbackUrl") ?? "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (justRegistered) toast.success("Pendaftaran berhasil! Silakan masuk dengan email dan password Anda.");
    if (justReset) toast.success("Password baru tersimpan. Silakan masuk.");
  }, [justRegistered, justReset]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        redirect: false,
        phone,
        password,
      });

      if (res?.error) {
        toast.error(res.error);
        setLoading(false);
        return;
      }

      if (res?.ok) {
        toast.success("Berhasil masuk! Mengalihkan...");
        // Hard navigation untuk memotong masalah cache Next.js router
        // Browser akan langsung memuat ulang halaman dashboard
        window.location.href = next;
      }
    } catch {
      toast.error("Terjadi kesalahan saat login. Silakan coba lagi.");
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Selamat datang"
      accent="kembali."
      subtitle="Masuk untuk mengakses video, artikel, dan tips perawatan di Cleanova Circle."
    >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Nomor Telepon / Email</label>
            <input
              type="text"
              autoComplete="username"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:ring-2 focus:ring-plum/40 focus:border-transparent transition-all"
              placeholder="08123456789 atau email@anda.com"
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <label className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Password</label>
              <Link href="/lupa-password" className="text-sm font-medium text-plum hover:underline underline-offset-4 dark:text-lavender">Lupa password?</Link>
            </div>
            <PasswordInput
              value={password}
              onChange={setPassword}
              placeholder="Masukkan password Anda"
              required
              autoComplete="current-password"
            />
          </div>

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
                Masuk...
              </span>
            ) : (
              "Masuk Sekarang"
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-stone-500 dark:text-stone-400">
          Belum punya akun?{" "}
          <Link href={next !== "/dashboard" ? `/register?callbackUrl=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-ink underline underline-offset-4 decoration-stone-300 hover:decoration-ink dark:text-white">
            Daftar di sini
          </Link>
        </p>
    </AuthShell>
  );
}
