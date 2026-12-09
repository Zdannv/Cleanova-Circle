"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { submitCollab } from "../app/actions/collab";
import { COLLAB_MESSAGE_MAX, COLLAB_MESSAGE_MIN, COLLAB_TYPES, collabTypeLabel } from "../lib/collab";

/** Ikon garis (viewBox 24) untuk tiap jenis kerja sama. */
const TYPE_ICON: Record<string, string> = {
  reseller: "M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z",
  toko: "M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016c.896 0 1.7-.393 2.25-1.015a3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z",
  distributor: "M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
  konten: "m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z",
  event: "M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 0 1 0 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 0 1 0-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375Z",
  b2b: "M21 11.25v8.25a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 1 0 9.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1 1 14.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z",
  media: "M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 0 1-2.25 2.25M16.5 7.5V18a2.25 2.25 0 0 0 2.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 0 0 2.25 2.25h13.5M6 7.5h3v3H6v-3Z",
  lainnya: "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z",
};

const HASH = "#kolaborasi";

type Fields = { type: string; name: string; company: string; email: string; phone: string; city: string; social: string; message: string; website: string };
const EMPTY: Fields = { type: "", name: "", company: "", email: "", phone: "", city: "", social: "", message: "", website: "" };

const PLACEHOLDER: Record<string, string> = {
  reseller: "Contoh: Saya punya toko online aksesori di Shopee, ingin jadi reseller untuk area Surabaya.",
  toko: "Contoh: Kami toko emas di Malang, ingin menjual Cleanova di kasir dan memakainya untuk layanan cuci perhiasan.",
  distributor: "Contoh: Kami jaringan toko kosmetik dengan 6 cabang, ingin tahu harga partai dan minimal order.",
  konten: "Contoh: Saya kreator TikTok seputar perhiasan (25 ribu pengikut), tertarik review dan afiliasi.",
  event: "Contoh: Kami mengadakan bazar pernikahan bulan depan dan mencari tenant atau sponsor.",
  b2b: "Contoh: Kami butuh 150 hampers untuk klien kantor akhir tahun.",
  media: "Contoh: Kami dari majalah gaya hidup, ingin mewawancarai tim Cleanova.",
};

/**
 * Tombol "Kolaborasi & kerja sama" + popup form. Bisa juga dibuka dari link mana pun
 * yang mengarah ke #kolaborasi (mis. kartu Kolaborasi di halaman kontak).
 */
export default function CollabDialog({ className, label = "Kolaborasi & kerja sama", waNumber }: { className?: string; label?: string; waNumber?: string | null }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const sent = useRef(false);

  /** Buka popup; form dikosongkan lagi kalau pengajuan sebelumnya sudah terkirim. */
  const openDialog = useCallback(() => {
    if (sent.current) {
      sent.current = false;
      setDone(false);
      setF(EMPTY);
    }
    setOpen(true);
  }, []);

  // Buka otomatis bila URL berakhiran #kolaborasi.
  useEffect(() => {
    const check = () => {
      if (window.location.hash === HASH) openDialog();
    };
    const first = setTimeout(check, 0);
    window.addEventListener("hashchange", check);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", check);
    };
  }, [openDialog]);

  // Kunci scroll halaman, fokus ke panel, tutup dengan Esc.
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    setOpen(false);
    if (window.location.hash === HASH) history.replaceState(null, "", window.location.pathname + window.location.search);
    trigger.current?.focus();
  }

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((p) => ({ ...p, [key]: e.target.value }));
    if (errors[key]) setErrors((p) => ({ ...p, [key]: "" }));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      try {
        const res = await submitCollab(f);
        if (res.ok) {
          sent.current = true;
          setDone(true);
          setErrors({});
          panel.current?.scrollTo({ top: 0 });
        } else {
          setErrors(res.fieldErrors ?? {});
          setFormError(res.error);
        }
      } catch {
        setFormError("Koneksi terputus. Coba kirim lagi.");
      }
    });
  }

  const first = f.name.trim().split(" ")[0] || "kamu";
  const waText = `Halo Cleanova, saya ${f.name.trim()}${f.company.trim() ? ` dari ${f.company.trim()}` : ""}. Saya baru mengisi form kolaborasi (${collabTypeLabel(f.type)}) di website.`;
  const waHref = waNumber ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}` : null;

  const inputCls = (key: string) =>
    `w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-stone-400 focus:outline-none focus:ring-4 ${
      errors[key] ? "border-rose-400 focus:border-rose-400 focus:ring-rose-100" : "border-stone-200 focus:border-amber-400 focus:ring-amber-200/60"
    }`;
  const err = (k: string) => (errors[k] ? <p className="mt-1.5 text-xs text-rose-600">{errors[k]}</p> : null);

  return (
    <>
      <button ref={trigger} type="button" onClick={openDialog} className={className} aria-haspopup="dialog">
        {label}
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="collab-title">
          <button type="button" aria-label="Tutup" onClick={close} className="absolute inset-0 bg-ink/55 backdrop-blur-sm" />
          <div
            ref={panel}
            tabIndex={-1}
            className="relative max-h-[92svh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-white text-left text-ink shadow-2xl outline-none animate-rise [animation-duration:350ms] sm:rounded-[1.75rem]"
          >
            <div className="relative overflow-hidden bg-plum-deep px-6 pb-7 pt-6 text-white sm:px-8">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-amber-500/30 blur-3xl" />
              <button type="button" onClick={close} aria-label="Tutup" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
              </button>
              <p className="eyebrow relative text-lavender">Kolaborasi</p>
              <h2 id="collab-title" className="relative mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                {done ? "Terkirim!" : "Ayo bikin sesuatu"} <span className="font-serif italic font-normal text-lavender">{done ? "" : "bareng."}</span>
              </h2>
              {!done && <p className="relative mt-2 max-w-md text-sm text-white/75">Ceritakan siapa kamu dan kerja sama seperti apa yang kamu bayangkan. Tim Cleanova akan menghubungimu.</p>}
            </div>

            {done ? (
              <div className="px-6 py-8 sm:px-8">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                </span>
                <p className="mt-5 text-xl font-semibold">Terima kasih, {first}.</p>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-600">
                  Pengajuan <b className="text-ink">{collabTypeLabel(f.type)}</b> sudah sampai ke tim Cleanova. Kami akan membalas lewat WhatsApp atau email yang kamu isi.
                </p>
                <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                  {waHref && (
                    <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-plum">
                      Butuh cepat? Chat WhatsApp
                    </a>
                  )}
                  <button type="button" onClick={close} className="rounded-full border border-stone-200 px-6 py-3 text-sm font-semibold hover:border-stone-300">
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="space-y-6 px-6 py-6 sm:px-8">
                <fieldset>
                  <legend className="mb-2.5 text-sm font-semibold">Jenis kerja sama</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {COLLAB_TYPES.map((t) => {
                      const active = f.type === t.key;
                      return (
                        <button
                          key={t.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setF((p) => ({ ...p, type: t.key }));
                            setErrors((p) => ({ ...p, type: "" }));
                          }}
                          className={`relative rounded-xl border px-3 py-2.5 text-left transition-[border-color,background-color,transform] ${active ? "-translate-y-0.5 border-plum bg-lavender-soft/70 shadow-[0_8px_16px_-10px_rgba(42,23,72,0.5)]" : "border-stone-200 hover:-translate-y-0.5 hover:border-stone-300"}`}
                        >
                          {active && (
                            <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full text-[#3b2a10] shadow ring-2 ring-white" style={{ background: "linear-gradient(135deg,#f6e7bf,#d1ad66 45%,#b48a45)" }}>
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                            </span>
                          )}
                          <span className={`mb-1.5 grid h-8 w-8 place-items-center rounded-lg transition-colors ${active ? "bg-plum text-white" : "bg-mist text-plum"}`}>
                            <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d={TYPE_ICON[t.key] ?? TYPE_ICON.lainnya} /></svg>
                          </span>
                          <span className={`block text-[13px] font-semibold leading-snug ${active ? "text-plum" : "text-ink"}`}>{t.label}</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-stone-500">{t.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                  {err("type")}
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-stone-600">Nama lengkap *</span>
                    <input value={f.name} onChange={set("name")} autoComplete="name" maxLength={80} className={inputCls("name")} />
                    {err("name")}
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-stone-600">Brand / instansi</span>
                    <input value={f.company} onChange={set("company")} autoComplete="organization" maxLength={100} placeholder="Opsional" className={inputCls("company")} />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-stone-600">Email *</span>
                    <input type="email" value={f.email} onChange={set("email")} autoComplete="email" maxLength={120} className={inputCls("email")} />
                    {err("email")}
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-stone-600">No. WhatsApp *</span>
                    <input type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" maxLength={25} placeholder="0812 3456 7890" className={inputCls("phone")} />
                    {err("phone")}
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-stone-600">Kota</span>
                    <input value={f.city} onChange={set("city")} autoComplete="address-level2" maxLength={60} placeholder="Opsional" className={inputCls("city")} />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-stone-600">Instagram / TikTok / website</span>
                    <input value={f.social} onChange={set("social")} maxLength={200} placeholder="@namaakun atau link" className={inputCls("social")} />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 flex justify-between text-xs font-medium text-stone-600">
                    Ceritakan idemu *<span className={f.message.trim().length < COLLAB_MESSAGE_MIN ? "text-stone-400" : "text-emerald-600"}>{f.message.trim().length}/{COLLAB_MESSAGE_MAX}</span>
                  </span>
                  <textarea
                    value={f.message}
                    onChange={set("message")}
                    rows={4}
                    maxLength={COLLAB_MESSAGE_MAX}
                    placeholder={PLACEHOLDER[f.type] ?? "Apa yang ingin kamu kerjakan bersama Cleanova? Sertakan perkiraan jumlah, waktu, atau target bila ada."}
                    className={`${inputCls("message")} resize-y`}
                  />
                  {err("message")}
                </label>

                {/* Jebakan bot: tidak terlihat oleh manusia. */}
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set("website")} className="absolute -left-[9999px] h-0 w-0 opacity-0" />

                {formError && (
                  <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {formError}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-4 border-t border-stone-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-relaxed text-stone-500">
                    Datamu hanya dipakai tim Cleanova untuk membahas kerja sama ini. Baca{" "}
                    <Link href="/kebijakan/privasi" className="font-medium text-plum underline-offset-2 hover:underline">
                      kebijakan privasi
                    </Link>
                    .
                  </p>
                  <button type="submit" disabled={pending} className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-plum disabled:opacity-60">
                    {pending ? "Mengirim…" : "Kirim pengajuan"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
