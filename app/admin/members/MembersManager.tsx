"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createPasswordLinkAction, createUserAction, deleteUserAction, setUserRoleAction, type ActionResult } from "../actions";
import { AdminPageHeader, Badge, EmptyRow, Field, StatCard, btn, inputCls } from "../ui";

type Member = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: "USER" | "ADMIN";
  avatar: string | null;
  acceptsMarketing: boolean;
  createdAt: string;
  watched: number;
  comments: number;
  orders: number;
};

const handle = (res: ActionResult, ok: string) => {
  if (res.ok) toast.success(ok);
  else toast.error(res.error);
  return res.ok;
};

export default function MembersManager({ users, currentUserId }: { users: Member[]; currentUserId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<"" | "USER" | "ADMIN">("");
  const [open, setOpen] = useState(false);
  const [resetFor, setResetFor] = useState<Member | null>(null);
  const [resetLink, setResetLink] = useState<{ url: string; emailed: boolean } | null>(null);

  const makeLink = (u: Member, sendEmail: boolean) =>
    startTransition(async () => {
      const res = await createPasswordLinkAction(u.id, sendEmail).catch(() => ({ ok: false as const, error: "Gagal membuat link." }));
      if (!res.ok) return void toast.error(res.error);
      setResetLink({ url: res.url, emailed: res.emailed });
      if (sendEmail) toast[res.emailed ? "success" : "error"](res.emailed ? `Link dikirim ke ${u.email}.` : "Email gagal terkirim — salin link dan kirim lewat WA.");
    });

  const q = query.trim().toLowerCase();
  const filtered = users.filter(
    (u) => (!role || u.role === role) && (!q || u.name.toLowerCase().includes(q) || (u.email ?? "").includes(q) || (u.phone ?? "").includes(q))
  );
  const admins = users.filter((u) => u.role === "ADMIN").length;
  const subscribers = users.filter((u) => u.acceptsMarketing && u.email).length;
  const thisMonth = users.filter((u) => {
    const d = new Date(u.createdAt);
    const n = new Date();
    return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
  }).length;

  const create = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      if (handle(await createUserAction(fd), "Akun dibuat.")) {
        form.reset();
        setOpen(false);
        router.refresh();
      }
    });
  };

  return (
    <>
      <AdminPageHeader
        title="Member"
        description="Akun komunitas Cleanova Circle. Member bisa daftar sendiri lewat halaman Daftar, atau dibuatkan admin di sini."
        actions={<button type="button" onClick={() => setOpen(true)} className={btn.primary}>+ Buat akun</button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total akun" value={users.length} />
        <StatCard label="Baru bulan ini" value={thisMonth} />
        <StatCard label="Admin" value={admins} />
        <StatCard label="Terima email promo" value={subscribers} href="/admin/marketing" />
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, email, atau telepon…" className={`${inputCls} sm:max-w-xs`} aria-label="Cari member" />
        <select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className={`${inputCls} sm:max-w-[180px]`} aria-label="Filter role">
          <option value="">Semua role</option>
          <option value="USER">Member</option>
          <option value="ADMIN">Admin</option>
        </select>
        <p className="self-center text-sm text-stone-500 sm:ml-auto">{filtered.length} akun</p>
      </div>

      {filtered.length === 0 ? (
        <EmptyRow>Tidak ada akun yang cocok.</EmptyRow>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-stone-100 bg-mist/60 text-xs uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-stone-950/40">
                <tr>
                  <th className="px-5 py-3 font-semibold">Nama</th>
                  <th className="px-5 py-3 font-semibold">Kontak</th>
                  <th className="px-5 py-3 font-semibold">Aktivitas</th>
                  <th className="px-5 py-3 font-semibold">Bergabung</th>
                  <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {filtered.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id} className="align-middle">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/avatar/${u.avatar || "1.png"}`} alt="" className="h-9 w-9 rounded-full bg-lavender-soft object-contain p-0.5" />
                          <div>
                            <p className="font-semibold">{u.name}{isSelf && <span className="ml-1.5 text-xs font-normal text-stone-400">(kamu)</span>}</p>
                            <div className="mt-0.5 flex gap-1.5">
                              {u.role === "ADMIN" ? <Badge tone="brand">Admin</Badge> : <Badge>Member</Badge>}
                              {u.acceptsMarketing && u.email && <Badge tone="success">Promo</Badge>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-stone-600 dark:text-stone-300">
                        <p>{u.email || "—"}</p>
                        <p className="text-xs text-stone-400">{u.phone || ""}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-stone-500">
                        {u.watched} video · {u.comments} komentar · {u.orders} pesanan
                      </td>
                      <td className="px-5 py-3.5 text-xs text-stone-500">{new Date(u.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            disabled={isPending}
                            className={btn.ghost}
                            onClick={() => {
                              setResetLink(null);
                              setResetFor(u);
                            }}
                          >
                            Reset password
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || isPending}
                            className={btn.ghost}
                            title={isSelf ? "Tidak bisa mengubah role sendiri" : undefined}
                            onClick={() => {
                              const next = u.role === "ADMIN" ? "USER" : "ADMIN";
                              if (!confirm(next === "ADMIN" ? `Jadikan ${u.name} admin? Admin bisa mengubah semua konten & data.` : `Cabut akses admin ${u.name}?`)) return;
                              startTransition(async () => { if (handle(await setUserRoleAction(u.id, next), "Role diperbarui.")) router.refresh(); });
                            }}
                          >
                            {u.role === "ADMIN" ? "Jadikan member" : "Jadikan admin"}
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || isPending}
                            className={`${btn.ghost} hover:text-rose-600`}
                            onClick={() => {
                              if (!confirm(`Hapus akun ${u.name}? Progres, catatan, komentar, dan bookmark-nya ikut terhapus.`)) return;
                              startTransition(async () => { if (handle(await deleteUserAction(u.id), "Akun dihapus.")) router.refresh(); });
                            }}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Buat akun">
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <form onSubmit={create} className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-mist shadow-2xl dark:bg-stone-950">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="text-lg font-semibold">Buat akun</h2>
              <button type="button" onClick={() => setOpen(false)} className={btn.icon} aria-label="Tutup panel">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <Field label="Nama" htmlFor="m-name"><input id="m-name" name="name" required className={inputCls} /></Field>
              <Field label="Email" htmlFor="m-email"><input id="m-email" name="email" type="email" className={inputCls} placeholder="nama@email.com" /></Field>
              <Field label="Nomor telepon" htmlFor="m-phone" hint="Isi email atau nomor telepon (keduanya bisa dipakai untuk login)."><input id="m-phone" name="phone" inputMode="tel" className={inputCls} placeholder="08…" /></Field>
              <Field label="Password awal (opsional)" htmlFor="m-pass" hint="Kosongkan bila email diisi — member akan menerima link untuk membuat password sendiri. Password tidak pernah dikirim lewat email.">
                <input id="m-pass" name="password" type="text" minLength={6} className={inputCls} autoComplete="new-password" />
              </Field>
              <Field label="Role" htmlFor="m-role">
                <select id="m-role" name="role" defaultValue="USER" className={inputCls}>
                  <option value="USER">Member</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </Field>
            </div>
            <div className="flex justify-end gap-2 border-t border-stone-200 bg-white px-5 py-4 dark:border-stone-800 dark:bg-stone-900">
              <button type="button" onClick={() => setOpen(false)} className={btn.secondary}>Batal</button>
              <button type="submit" disabled={isPending} className={btn.primary}>{isPending ? "Membuat…" : "Buat akun"}</button>
            </div>
          </form>
        </div>
      )}
      {resetFor && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Reset password member">
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/40" onClick={() => setResetFor(null)} />
          <div className="relative w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl animate-rise [animation-duration:300ms] sm:rounded-3xl dark:bg-stone-900">
            <h2 className="text-lg font-semibold">Reset password {resetFor.name}</h2>
            <p className="mt-1 text-sm text-stone-500">
              Buat link sekali pakai (berlaku 3 hari) supaya member membuat password baru sendiri. Password lama tetap berlaku sampai link dipakai.
            </p>
            {resetLink ? (
              <div className="mt-5 space-y-3">
                <input readOnly value={resetLink.url} onFocus={(e) => e.currentTarget.select()} className={`${inputCls} font-mono text-xs`} aria-label="Link reset password" />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={btn.primary}
                    onClick={async () => {
                      await navigator.clipboard.writeText(resetLink.url).catch(() => {});
                      toast.success("Link disalin.");
                    }}
                  >
                    Salin link
                  </button>
                  {resetFor.phone && (
                    <a
                      className={btn.secondary}
                      target="_blank"
                      rel="noopener noreferrer"
                      href={`https://wa.me/${resetFor.phone.replace(/\D/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(`Halo ${resetFor.name.split(" ")[0]}, ini link untuk membuat password baru akun Cleanova Circle (berlaku 3 hari): ${resetLink.url}`)}`}
                    >
                      Kirim via WhatsApp
                    </a>
                  )}
                </div>
                {resetLink.emailed && <p className="text-xs text-emerald-600">Link juga sudah dikirim ke {resetFor.email}.</p>}
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap gap-2">
                {resetFor.email && (
                  <button type="button" className={btn.primary} disabled={isPending} onClick={() => makeLink(resetFor, true)}>
                    Kirim link ke email
                  </button>
                )}
                <button type="button" className={resetFor.email ? btn.secondary : btn.primary} disabled={isPending} onClick={() => makeLink(resetFor, false)}>
                  Buat link saja
                </button>
              </div>
            )}
            <button type="button" onClick={() => setResetFor(null)} className={`${btn.ghost} mt-4`}>Tutup</button>
          </div>
        </div>
      )}
    </>
  );
}
