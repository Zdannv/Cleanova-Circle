"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { lookupOrderAction } from "./actions";

const inputCls =
  "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm placeholder:text-stone-400 focus:border-plum/40 focus:outline-none focus:ring-2 focus:ring-lavender/50 dark:border-stone-700 dark:bg-stone-900";

export default function LookupForm() {
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        const res = await lookupOrderAction(number, email).catch(() => ({ ok: false as const, error: "Terjadi kesalahan. Coba lagi." }));
        if (!res.ok) {
          setLoading(false);
          return toast.error(res.error);
        }
        router.push(res.url);
      }}
      className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]"
    >
      <label className="sr-only" htmlFor="lookup-number">Nomor pesanan</label>
      <input id="lookup-number" value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} placeholder="No. pesanan, mis. A1B2C3D4" className={`${inputCls} font-mono uppercase placeholder:font-sans placeholder:normal-case`} required />
      <label className="sr-only" htmlFor="lookup-email">Email saat checkout</label>
      <input id="lookup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email saat checkout" className={inputCls} autoComplete="email" required />
      <button type="submit" disabled={loading} className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-plum disabled:opacity-50 dark:bg-white dark:text-ink">
        {loading ? "Mencari…" : "Lacak"}
      </button>
    </form>
  );
}
