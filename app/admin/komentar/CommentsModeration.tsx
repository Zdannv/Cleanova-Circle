"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminPageHeader, Badge, EmptyRow, btn, inputCls } from "../ui";
import { deleteCommentAdminAction } from "../actions";

export type CommentRow = {
  id: string;
  content: string;
  createdAt: string;
  isReply: boolean;
  replies: number;
  author: string;
  avatar: string | null;
  contact: string;
  videoId: string;
  videoTitle: string;
};

const ago = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso));

export default function CommentsModeration({ comments }: { comments: CommentRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return comments;
    return comments.filter((c) => [c.content, c.author, c.videoTitle, c.contact].some((f) => f.toLowerCase().includes(s)));
  }, [comments, q]);

  const remove = (id: string) =>
    start(async () => {
      const res = await deleteCommentAdminAction(id).catch(() => ({ ok: false as const, error: "Gagal menghapus." }));
      setConfirming(null);
      if (!res.ok) return void toast.error(res.error);
      toast.success("Komentar dihapus.");
      router.refresh();
    });

  return (
    <div>
      <AdminPageHeader title="Komentar" description="Komentar terbaru di video Circle. Hapus yang spam, kasar, atau berisi data pribadi." />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari isi komentar, nama, atau judul video…" aria-label="Cari komentar" className={`${inputCls} sm:max-w-md`} />
        <p className="text-sm text-stone-500 sm:ml-auto">{filtered.length} komentar</p>
      </div>

      {filtered.length === 0 ? (
        <EmptyRow>{comments.length === 0 ? "Belum ada komentar dari member." : "Tidak ada komentar yang cocok."}</EmptyRow>
      ) : (
        <ul className="space-y-2">
          {filtered.map((c) => (
            <li key={c.id} className="flex gap-4 rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <span className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-full bg-lavender-soft dark:bg-stone-800">
                <Image src={`/avatar/${c.avatar || "1.png"}`} alt="" fill sizes="40px" className="object-contain p-1" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className="font-semibold">{c.author}</span>
                  {c.contact && <span className="text-xs text-stone-400">{c.contact}</span>}
                  {c.isReply && <Badge>Balasan</Badge>}
                  {c.replies > 0 && <Badge tone="info">{c.replies} balasan</Badge>}
                  <span className="text-xs text-stone-400">· {ago(c.createdAt)}</span>
                </div>
                <p className="mt-1 whitespace-pre-line break-words text-sm text-stone-700 dark:text-stone-200">{c.content}</p>
                <Link href={`/dashboard/videos/${c.videoId}`} target="_blank" className="mt-2 inline-block max-w-full truncate text-xs font-medium text-plum hover:underline dark:text-lavender">
                  di: {c.videoTitle}
                </Link>
              </div>
              <div className="flex-shrink-0 self-start">
                {confirming === c.id ? (
                  <span className="flex flex-col gap-1 sm:flex-row">
                    <button type="button" className={btn.danger} disabled={pending} onClick={() => remove(c.id)}>
                      {pending ? "…" : c.replies ? `Hapus + ${c.replies} balasan` : "Ya, hapus"}
                    </button>
                    <button type="button" className={btn.mini} onClick={() => setConfirming(null)}>Batal</button>
                  </span>
                ) : (
                  <button type="button" className={btn.mini} onClick={() => setConfirming(c.id)}>Hapus</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
