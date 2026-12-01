"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminPageHeader, Badge, EmptyRow, Field, Switch, btn, inputCls } from "../ui";
import { deleteVoucherAction, saveVoucherAction, setVoucherActiveAction, type VoucherInput } from "./actions";

export type VoucherRow = {
  id: string;
  code: string;
  description: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  quota: number | null;
  usedCount: number;
  membersOnly: boolean;
  autoApply: boolean;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  totalDiscount: number;
};

const rupiah = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const dateID = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));
const toInputDate = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(iso)) : "");

function state(v: VoucherRow, now: number): { label: string; tone: "success" | "neutral" | "warning" | "danger" } {
  if (!v.isActive) return { label: "Nonaktif", tone: "neutral" };
  if (v.endsAt && new Date(v.endsAt).getTime() < now) return { label: "Berakhir", tone: "danger" };
  if (v.quota != null && v.usedCount >= v.quota) return { label: "Kuota habis", tone: "danger" };
  if (v.startsAt && new Date(v.startsAt).getTime() > now) return { label: "Terjadwal", tone: "warning" };
  return { label: "Aktif", tone: "success" };
}

const ruleText = (v: Pick<VoucherRow, "type" | "value" | "maxDiscount" | "minSpend">) =>
  `${v.type === "PERCENT" ? `${v.value}%${v.maxDiscount ? ` (maks ${rupiah(v.maxDiscount)})` : ""}` : rupiah(v.value)}${v.minSpend ? ` · min. ${rupiah(v.minSpend)}` : ""}`;

const EMPTY: VoucherInput = {
  code: "",
  description: "",
  type: "PERCENT",
  value: 10,
  minSpend: 0,
  maxDiscount: null,
  quota: null,
  membersOnly: false,
  autoApply: false,
  startsAt: null,
  endsAt: null,
  isActive: true,
};

export default function VouchersClient({ vouchers, now }: { vouchers: VoucherRow[]; now: number }) {
  const router = useRouter();
  const [editing, setEditing] = useState<{ id: string | null; data: VoucherInput } | null>(null);
  const [pending, start] = useTransition();

  const open = (v?: VoucherRow) =>
    setEditing(
      v
        ? {
            id: v.id,
            data: {
              code: v.code,
              description: v.description,
              type: v.type,
              value: v.value,
              minSpend: v.minSpend,
              maxDiscount: v.maxDiscount,
              quota: v.quota,
              membersOnly: v.membersOnly,
              autoApply: v.autoApply,
              startsAt: toInputDate(v.startsAt) || null,
              endsAt: toInputDate(v.endsAt) || null,
              isActive: v.isActive,
            },
          }
        : { id: null, data: { ...EMPTY } }
    );

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string, after?: () => void) =>
    start(async () => {
      const res = await fn().catch(() => ({ ok: false, error: "Terjadi kesalahan." }));
      if (!res.ok) return void toast.error(res.error ?? "Gagal.");
      toast.success(success);
      after?.();
      router.refresh();
    });

  const totalSaved = vouchers.reduce((a, v) => a + v.totalDiscount, 0);
  const active = vouchers.filter((v) => state(v, now).label === "Aktif").length;

  return (
    <div>
      <AdminPageHeader
        title="Voucher"
        description="Kode diskon untuk checkout. Kuota berkurang saat pesanan lunas; potongan hanya berlaku untuk harga produk (ongkir tidak didiskon)."
        actions={
          <button type="button" className={btn.primary} onClick={() => open()}>
            + Voucher baru
          </button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-500">Voucher aktif</p>
          <p className="mt-1 text-2xl font-semibold">{active}</p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-500">Dipakai (pesanan lunas)</p>
          <p className="mt-1 text-2xl font-semibold">{vouchers.reduce((a, v) => a + v.usedCount, 0)}×</p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-500">Total potongan diberikan</p>
          <p className="mt-1 text-2xl font-semibold">{rupiah(totalSaved)}</p>
        </div>
      </div>

      {vouchers.length === 0 ? (
        <EmptyRow>
          Belum ada voucher. Coba buat <b>CIRCLE10</b> — diskon 10% khusus member, pasang otomatis — sebagai alasan orang mendaftar Cleanova Circle.
        </EmptyRow>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {vouchers.map((v) => {
            const st = state(v, now);
            const pct = v.quota ? Math.min(100, Math.round((v.usedCount / v.quota) * 100)) : null;
            return (
              <li key={v.id} className="flex flex-col rounded-2xl border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900">
                <div className="flex items-start gap-4 p-5">
                  <span className="grid h-12 min-w-[3rem] place-items-center rounded-xl border-2 border-dashed border-plum/30 bg-lavender-soft px-2 text-sm font-bold text-plum dark:border-lavender/30 dark:bg-stone-800 dark:text-lavender">
                    {v.type === "PERCENT" ? `${v.value}%` : `${Math.round(v.value / 1000)}rb`}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-base font-bold tracking-wider">{v.code}</p>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      {v.membersOnly && <Badge tone="brand">Khusus member</Badge>}
                      {v.autoApply && <Badge tone="info">Otomatis</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">{ruleText(v)}</p>
                    {v.description && <p className="mt-0.5 truncate text-xs text-stone-400">{v.description}</p>}
                    <p className="mt-2 text-xs text-stone-400">
                      {v.startsAt || v.endsAt
                        ? `${v.startsAt ? dateID(v.startsAt) : "Sekarang"} – ${v.endsAt ? dateID(v.endsAt) : "tanpa batas"}`
                        : "Tanpa batas waktu"}
                    </p>
                  </div>
                </div>
                <div className="mt-auto border-t border-stone-100 px-5 py-3 dark:border-stone-800">
                  <div className="flex items-center justify-between gap-3 text-xs text-stone-500">
                    <span>
                      Dipakai <b className="text-ink dark:text-white">{v.usedCount}</b>
                      {v.quota ? ` / ${v.quota}` : "×"} · hemat {rupiah(v.totalDiscount)}
                    </span>
                    <span className="flex gap-1">
                      <button type="button" className={btn.mini} onClick={() => open(v)}>Ubah</button>
                      <button type="button" className={btn.mini} disabled={pending} onClick={() => run(() => setVoucherActiveAction(v.id, !v.isActive), v.isActive ? "Voucher dinonaktifkan." : "Voucher diaktifkan.")}>
                        {v.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </span>
                  </div>
                  {pct != null && (
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                      <span className="block h-full rounded-full bg-plum dark:bg-lavender" style={{ width: `${pct}%` }} />
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <VoucherDialog
          id={editing.id}
          initial={editing.data}
          pending={pending}
          onClose={() => setEditing(null)}
          onSave={(data) => run(() => saveVoucherAction(editing.id, data), editing.id ? "Voucher diperbarui." : "Voucher dibuat.", () => setEditing(null))}
          onDelete={
            editing.id
              ? () => {
                  if (confirm(`Hapus voucher ${editing.data.code}? Riwayat pesanan tetap menyimpan kodenya.`))
                    run(() => deleteVoucherAction(editing.id!), "Voucher dihapus.", () => setEditing(null));
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

function VoucherDialog({
  id,
  initial,
  pending,
  onClose,
  onSave,
  onDelete,
}: {
  id: string | null;
  initial: VoucherInput;
  pending: boolean;
  onClose: () => void;
  onSave: (d: VoucherInput) => void;
  onDelete?: () => void;
}) {
  const [d, setD] = useState<VoucherInput>(initial);
  const set = <K extends keyof VoucherInput>(k: K, v: VoucherInput[K]) => setD((p) => ({ ...p, [k]: v }));
  const num = (v: string) => (v === "" ? null : Number(v.replace(/\D/g, "")));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={id ? "Ubah voucher" : "Voucher baru"}>
      <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(d);
        }}
        className="relative max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl animate-rise [animation-duration:300ms] sm:rounded-3xl dark:bg-stone-900"
      >
        <h2 className="text-xl font-semibold">{id ? "Ubah voucher" : "Voucher baru"}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Kode" htmlFor="v-code" className="sm:col-span-2" hint="Huruf besar & angka, mis. CIRCLE10.">
            <input id="v-code" value={d.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))} className={`${inputCls} font-mono font-semibold tracking-wider`} required maxLength={24} />
          </Field>
          <Field label="Keterangan (tampil di keranjang)" htmlFor="v-desc" className="sm:col-span-2">
            <input id="v-desc" value={d.description} onChange={(e) => set("description", e.target.value)} className={inputCls} placeholder="Diskon member Cleanova Circle" maxLength={140} />
          </Field>
          <Field label="Jenis potongan">
            <div className="flex gap-1 rounded-full bg-stone-100 p-1 dark:bg-stone-800">
              {(["PERCENT", "FIXED"] as const).map((t) => (
                <button key={t} type="button" onClick={() => set("type", t)} className={`flex-1 rounded-full px-3 py-1.5 text-sm font-semibold ${d.type === t ? "bg-white text-ink shadow-sm dark:bg-stone-950 dark:text-white" : "text-stone-500"}`}>
                  {t === "PERCENT" ? "Persen" : "Nominal"}
                </button>
              ))}
            </div>
          </Field>
          <Field label={d.type === "PERCENT" ? "Diskon (%)" : "Potongan (Rp)"} htmlFor="v-value">
            <input id="v-value" inputMode="numeric" value={d.value || ""} onChange={(e) => set("value", num(e.target.value) ?? 0)} className={inputCls} required />
          </Field>
          {d.type === "PERCENT" && (
            <Field label="Maks. potongan (Rp)" htmlFor="v-max" hint="Kosongkan bila tanpa batas.">
              <input id="v-max" inputMode="numeric" value={d.maxDiscount ?? ""} onChange={(e) => set("maxDiscount", num(e.target.value))} className={inputCls} />
            </Field>
          )}
          <Field label="Min. belanja (Rp)" htmlFor="v-min">
            <input id="v-min" inputMode="numeric" value={d.minSpend || ""} onChange={(e) => set("minSpend", num(e.target.value) ?? 0)} className={inputCls} placeholder="0" />
          </Field>
          <Field label="Kuota pemakaian" htmlFor="v-quota" hint="Kosongkan bila tanpa batas.">
            <input id="v-quota" inputMode="numeric" value={d.quota ?? ""} onChange={(e) => set("quota", num(e.target.value))} className={inputCls} />
          </Field>
          <Field label="Mulai" htmlFor="v-start">
            <input id="v-start" type="date" value={d.startsAt ?? ""} onChange={(e) => set("startsAt", e.target.value || null)} className={inputCls} />
          </Field>
          <Field label="Berakhir" htmlFor="v-end">
            <input id="v-end" type="date" value={d.endsAt ?? ""} onChange={(e) => set("endsAt", e.target.value || null)} className={inputCls} />
          </Field>
          <div className="space-y-2 sm:col-span-2">
            <Switch label="Khusus member Cleanova Circle" description="Pembeli harus masuk ke akun untuk memakai voucher ini." checked={d.membersOnly} onChange={(v) => set("membersOnly", v)} />
            <Switch
              label="Pasang otomatis di keranjang"
              description={d.membersOnly ? "Member langsung mendapat potongan tanpa mengetik kode; tamu melihat ajakan daftar." : "Semua pembeli langsung mendapat potongan tanpa mengetik kode."}
              checked={d.autoApply}
              onChange={(v) => set("autoApply", v)}
            />
            <Switch label="Aktif" checked={d.isActive} onChange={(v) => set("isActive", v)} />
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {onDelete ? (
            <button type="button" className={btn.danger} onClick={onDelete} disabled={pending}>Hapus</button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" className={btn.secondary} onClick={onClose}>Batal</button>
            <button type="submit" className={btn.primary} disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
