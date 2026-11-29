"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import BeforeAfter from "../../dashboard/components/BeforeAfter";
import { careLabel, formatDateID } from "../../../lib/care";
import { AdminPageHeader, Badge, btn, inputCls } from "../ui";
import { approveGlowAction, deleteGlowAction, rejectGlowAction, setGlowFeaturedAction, type ActionResult } from "./actions";

export type ModPost = {
  id: string;
  beforeUrl: string;
  afterUrl: string;
  caption: string;
  jewelryType: string;
  allowRepost: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectReason: string | null;
  isFeatured: boolean;
  createdAt: string;
  author: string;
  contact: string;
  reactions: number;
};

const TABS: { key: ModPost["status"]; label: string }[] = [
  { key: "PENDING", label: "Menunggu" },
  { key: "APPROVED", label: "Tampil" },
  { key: "REJECTED", label: "Ditolak" },
];

const QUICK_REASONS = ["Foto kurang jelas", "Bukan foto perhiasan", "Sebelum & sesudah tidak sama", "Memuat info pribadi"];

export default function GaleriModeration({ posts }: { posts: ModPost[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<ModPost["status"]>(posts.some((p) => p.status === "PENDING") ? "PENDING" : "APPROVED");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0 } as Record<ModPost["status"], number>;
  posts.forEach((p) => counts[p.status]++);
  const shown = posts.filter((p) => p.status === tab).sort((a, b) => (tab === "APPROVED" ? +b.isFeatured - +a.isFeatured : 0));

  const run = (id: string, fn: () => Promise<ActionResult>, success: string) => {
    setBusy(id);
    startTransition(async () => {
      try {
        const res = await fn();
        if (res.ok) {
          toast.success(success);
          router.refresh();
        } else toast.error(res.error);
      } catch {
        toast.error("Terjadi kesalahan. Coba lagi.");
      } finally {
        setBusy(null);
      }
    });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <AdminPageHeader title="Galeri Kilau" description="Tinjau foto before–after kiriman member sebelum tampil di komunitas. Sematkan yang terbaik supaya muncul paling atas." />

      <div className="mb-6 inline-flex rounded-full bg-white p-1 shadow-sm dark:bg-stone-900" role="tablist" aria-label="Status kiriman">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${tab === t.key ? "bg-ink text-white dark:bg-white dark:text-ink" : "text-stone-500 hover:text-ink"}`}
          >
            {t.label}
            <span className={`rounded-full px-1.5 text-[11px] ${tab === t.key ? "bg-white/20" : t.key === "PENDING" && counts.PENDING > 0 ? "bg-rose-500 text-white" : "bg-stone-100 dark:bg-stone-800"}`}>{counts[t.key]}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white/60 px-6 py-16 text-center text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-900/40">
          {tab === "PENDING" ? "Tidak ada kiriman yang menunggu. Semua sudah ditinjau 🎉" : tab === "APPROVED" ? "Belum ada postingan yang tampil." : "Belum ada kiriman yang ditolak."}
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id} className={`overflow-hidden rounded-3xl border bg-white dark:bg-stone-900 ${busy === p.id ? "opacity-60" : ""} ${p.isFeatured ? "border-plum/40 ring-2 ring-plum/10" : "border-stone-200/80 dark:border-stone-800"}`}>
              <BeforeAfter before={p.beforeUrl} after={p.afterUrl} alt={p.caption || careLabel(p.jewelryType)} className="aspect-[4/5]" />
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="brand">{careLabel(p.jewelryType, true)}</Badge>
                  {p.allowRepost && <Badge tone="success">Boleh di-repost</Badge>}
                  {p.isFeatured && <Badge tone="info">Disematkan</Badge>}
                  {p.status === "APPROVED" && <span className="text-xs text-stone-500">✦ {p.reactions} kinclong</span>}
                </div>
                <div>
                  <p className="text-sm font-semibold">{p.author}</p>
                  <p className="truncate text-xs text-stone-500">
                    {p.contact} · {formatDateID(p.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                {p.caption && <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">{p.caption}</p>}
                {p.status === "REJECTED" && p.rejectReason && <p className="text-xs text-rose-600">Alasan: {p.rejectReason}</p>}

                {rejecting === p.id ? (
                  <div className="space-y-2 rounded-2xl bg-mist p-3 dark:bg-stone-800/60">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_REASONS.map((r) => (
                        <button key={r} type="button" onClick={() => setReason(r)} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${reason === r ? "border-ink bg-ink text-white" : "border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-900"}`}>
                          {r}
                        </button>
                      ))}
                    </div>
                    <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={160} placeholder="Alasan (dilihat member, opsional)" className={inputCls} />
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => setRejecting(null)} className={btn.mini}>Batal</button>
                      <button
                        type="button"
                        onClick={() => {
                          run(p.id, () => rejectGlowAction(p.id, reason), "Kiriman ditolak");
                          setRejecting(null);
                        }}
                        className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Tolak kiriman
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1 border-t border-stone-100 pt-3 dark:border-stone-800">
                    {p.status !== "APPROVED" && (
                      <button type="button" disabled={busy === p.id} onClick={() => run(p.id, () => approveGlowAction(p.id), "Kiriman tampil di galeri")} className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-plum dark:bg-white dark:text-ink">
                        Setujui
                      </button>
                    )}
                    {p.status === "APPROVED" && (
                      <button type="button" disabled={busy === p.id} onClick={() => run(p.id, () => setGlowFeaturedAction(p.id, !p.isFeatured), p.isFeatured ? "Sematan dilepas" : "Disematkan di atas galeri")} className={btn.mini}>
                        {p.isFeatured ? "Lepas sematan" : "Sematkan"}
                      </button>
                    )}
                    {p.status !== "REJECTED" && (
                      <button
                        type="button"
                        disabled={busy === p.id}
                        onClick={() => {
                          setReason("");
                          setRejecting(p.id);
                        }}
                        className={btn.mini}
                      >
                        {p.status === "APPROVED" ? "Turunkan" : "Tolak"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy === p.id}
                      onClick={() => {
                        if (confirm("Hapus kiriman ini secara permanen?")) run(p.id, () => deleteGlowAction(p.id), "Kiriman dihapus");
                      }}
                      className={`${btn.mini} ml-auto text-rose-600 hover:bg-rose-50 hover:text-rose-700`}
                    >
                      Hapus
                    </button>
                    <a href={p.afterUrl} target="_blank" rel="noreferrer" className={btn.mini}>
                      Foto ↗
                    </a>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
