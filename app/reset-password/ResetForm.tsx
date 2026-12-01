"use client";

import { useState } from "react";
import { toast } from "sonner";
import PasswordInput from "../components/PasswordInput";
import { AuthSubmit } from "../components/AuthFields";
import { resetPasswordAction } from "../lupa-password/actions";

export default function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Password minimal 6 karakter.");
    if (password !== confirm) return toast.error("Konfirmasi password tidak cocok.");
    setLoading(true);
    const res = await resetPasswordAction(token, password).catch(() => ({ ok: false as const, error: "Terjadi kesalahan. Coba lagi." }));
    if (!res.ok) {
      setLoading(false);
      return toast.error(res.error);
    }
    window.location.href = "/login?reset=1";
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-1.5">
        <label className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Password baru</label>
        <PasswordInput value={password} onChange={setPassword} placeholder="Minimal 6 karakter" required autoComplete="new-password" />
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium tracking-wide text-stone-700 dark:text-stone-300">Ulangi password</label>
        <PasswordInput value={confirm} onChange={setConfirm} placeholder="Ketik ulang password baru" required autoComplete="new-password" />
      </div>
      <AuthSubmit loading={loading} label="Simpan password" loadingLabel="Menyimpan…" />
    </form>
  );
}
