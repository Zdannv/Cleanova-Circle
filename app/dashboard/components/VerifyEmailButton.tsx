"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { resendVerifyEmailAction } from "../profile/actions";

export default function VerifyEmailButton({ label, className }: { label: string; className: string }) {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);

  const send = () =>
    start(async () => {
      const res = await resendVerifyEmailAction().catch(() => ({ ok: false as const, error: "Gagal mengirim. Coba lagi." }));
      if (!res.ok) return void toast.error(res.error);
      setSent(true);
      toast.success("Link verifikasi dikirim. Cek juga folder spam.");
    });

  return (
    <button type="button" onClick={send} disabled={pending || sent} className={className}>
      {pending ? "Mengirim…" : sent ? "Link terkirim" : label}
    </button>
  );
}
