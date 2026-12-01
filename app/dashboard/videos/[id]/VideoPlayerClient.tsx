"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  addNoteAction,
  deleteNoteAction,
  updateWatchedSecondsAction,
  markVideoCompletedAction,
  toggleBookmarkAction,
  toggleLikeAction,
  addCommentAction,
  deleteCommentAction,
} from "./actions";
import { COMMENT_MAX, NOTE_MAX } from "../../../../lib/validations";
import { toast } from "sonner";
import VideoCard, { type CardVideo } from "../../components/VideoCard";
import { formatDuration, getYouTubeId, isFileVideo, isVerticalVideo } from "../../../../lib/video";

type Video = {
  id: string;
  title: string;
  description: string;
  url: string;
  categoryId: string | null;
  Category?: { name: string } | null;
  toolsNeeded: string[];
  thumbnailUrl?: string | null;
  durationSeconds?: number | null;
  isVertical?: boolean;
};

type Note = { id: string; content: string; timestamp: number; createdAt: Date };

type Comment = {
  id: string;
  content: string;
  createdAt: Date;
  userId: string;
  parentId: string | null;
  User: { name: string; avatar: string | null };
};

const SAVE_EVERY_MS = 10_000;

type YTPlayer = { getCurrentTime?: () => number };
type YTWindow = Window & {
  YT?: { Player: new (id: string, opts: unknown) => YTPlayer; PlayerState: { PLAYING: number; PAUSED: number; ENDED: number } };
  onYouTubeIframeAPIReady?: () => void;
};

export default function VideoPlayerClient({
  video,
  related = [],
  initialNotes = [],
  initialProgress = false,
  initialWatchedSeconds = 0,
  userId,
  isBookmarked = false,
  initialComments = [],
  initialLikeCount = 0,
  isLiked = false,
  isAdmin = false,
}: {
  video: Video;
  related?: CardVideo[];
  initialNotes?: Note[];
  initialProgress?: boolean;
  initialWatchedSeconds?: number;
  userId?: string;
  isBookmarked?: boolean;
  initialComments?: Comment[];
  initialLikeCount?: number;
  isLiked?: boolean;
  isAdmin?: boolean;
}) {
  const youtubeId = getYouTubeId(video.url);
  const isFile = isFileVideo(video.url);
  const vertical = isVerticalVideo(video);

  const [isPending, startTransition] = useTransition();
  const [newNote, setNewNote] = useState("");
  const [completed, setCompleted] = useState(initialProgress);
  const [bookmarked, setBookmarked] = useState(isBookmarked);
  const [liked, setLiked] = useState(isLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");

  const ytPlayerRef = useRef<YTPlayer | null>(null);
  const fileRef = useRef<HTMLVideoElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const completedRef = useRef(initialProgress);

  // Ikuti nilai terbaru dari server (mis. setelah revalidate) tanpa efek.
  const [prevBookmarked, setPrevBookmarked] = useState(isBookmarked);
  if (isBookmarked !== prevBookmarked) {
    setPrevBookmarked(isBookmarked);
    setBookmarked(isBookmarked);
  }
  useEffect(() => {
    completedRef.current = completed;
  }, [completed]);

  const saveSeconds = (seconds: number) => {
    const s = Math.floor(seconds);
    if (s > 0) updateWatchedSecondsAction(video.id, s).catch(() => {});
  };
  const stopInterval = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
  };
  const markCompleted = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setCompleted(true);
    markVideoCompletedAction(video.id).catch(() => {});
  };

  // YouTube: pakai IFrame API untuk merekam progres.
  useEffect(() => {
    if (!youtubeId) return;
    if (!document.getElementById("yt-iframe-api")) {
      const tag = document.createElement("script");
      tag.id = "yt-iframe-api";
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
    const w = window as YTWindow;
    const init = () => {
      if (!w.YT) return;
      const S = w.YT.PlayerState;
      ytPlayerRef.current = new w.YT.Player("youtube-player", {
        events: {
          onStateChange: (e: { data: number }) => {
            if (e.data === S.PLAYING) {
              stopInterval();
              intervalRef.current = setInterval(() => saveSeconds(ytPlayerRef.current?.getCurrentTime?.() ?? 0), SAVE_EVERY_MS);
            }
            if (e.data === S.PAUSED || e.data === S.ENDED) {
              stopInterval();
              saveSeconds(ytPlayerRef.current?.getCurrentTime?.() ?? 0);
            }
            if (e.data === S.ENDED) markCompleted();
          },
        },
      });
    };
    if (w.YT?.Player) init();
    else w.onYouTubeIframeAPIReady = init;
    return stopInterval;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id, youtubeId]);

  useEffect(() => stopInterval, []);

  // MP4: lanjutkan dari posisi terakhir.
  const onFileLoaded = () => {
    const v = fileRef.current;
    if (!v) return;
    if (!initialProgress && initialWatchedSeconds > 0 && initialWatchedSeconds < v.duration - 5) {
      v.currentTime = initialWatchedSeconds;
    }
  };
  const onFilePlay = () => {
    stopInterval();
    intervalRef.current = setInterval(() => saveSeconds(fileRef.current?.currentTime ?? 0), SAVE_EVERY_MS);
  };
  const onFilePause = () => {
    stopInterval();
    saveSeconds(fileRef.current?.currentTime ?? 0);
  };

  const toggleLike = () => {
    const next = !liked;
    setLiked(next);
    setLikeCount((c) => (next ? c + 1 : c - 1));
    startTransition(async () => {
      try {
        await toggleLikeAction(video.id);
      } catch {
        setLiked(!next);
        setLikeCount((c) => (next ? c - 1 : c + 1));
      }
    });
  };
  const toggleBookmark = () => {
    const next = !bookmarked;
    setBookmarked(next);
    startTransition(async () => {
      try {
        await toggleBookmarkAction(video.id);
      } catch {
        setBookmarked(!next);
      }
    });
  };
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: video.title, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      /* dibatalkan pengguna */
    }
  };

  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newNote.trim();
    if (!text) return;
    setNewNote("");
    startTransition(async () => {
      const res = await addNoteAction(video.id, text).catch(() => ({ ok: false as const, error: "Gagal menyimpan catatan. Coba lagi." }));
      if (!res.ok) {
        setNewNote(text);
        toast.error(res.error);
      }
    });
  };
  const deleteNote = (id: string) => startTransition(async () => void (await deleteNoteAction(id).catch(() => {})));

  const submitComment = (content: string, parentId?: string) => {
    if (!content.trim()) return;
    startTransition(async () => {
      // Kalau gagal, teks dibiarkan di kolom supaya bisa dikirim ulang.
      const res = await addCommentAction(video.id, content.trim(), parentId).catch(() => ({ ok: false as const, error: "Gagal mengirim komentar. Coba lagi." }));
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (parentId) {
        setReplyContent("");
        setReplyingTo(null);
      } else setNewComment("");
    });
  };
  const deleteComment = (id: string) => {
    if (!confirm("Hapus komentar ini?")) return;
    startTransition(async () => void (await deleteCommentAction(id).catch(() => {})));
  };

  const topLevel = initialComments.filter((c) => !c.parentId);
  const replies = initialComments.reduce<Record<string, Comment[]>>((acc, c) => {
    if (c.parentId) (acc[c.parentId] ||= []).unshift(c);
    return acc;
  }, {});

  const duration = formatDuration(video.durationSeconds);
  const inputCls =
    "w-full rounded-2xl border border-stone-200 bg-white p-4 text-sm text-ink placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60 resize-none dark:border-stone-700 dark:bg-stone-900 dark:text-white dark:focus:ring-amber-900/40";

  /* ---------- Blok tampilan ---------- */

  const player = (
    <div
      className={`relative overflow-hidden rounded-[1.5rem] bg-black shadow-xl shadow-plum/10 ${
        vertical ? "mx-auto aspect-[9/16] w-full max-w-[400px] lg:h-[min(calc(100vh-150px),720px)] lg:w-auto lg:max-w-none" : "aspect-video w-full"
      }`}
    >
      {isFile ? (
        <video
          ref={fileRef}
          className="absolute inset-0 h-full w-full bg-black object-contain"
          src={video.url}
          poster={video.thumbnailUrl || undefined}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={onFileLoaded}
          onPlay={onFilePlay}
          onPause={onFilePause}
          onEnded={() => {
            onFilePause();
            markCompleted();
          }}
        />
      ) : youtubeId ? (
        <iframe
          id="youtube-player"
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1&enablejsapi=1`}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-sm text-stone-400">Format video tidak didukung</div>
      )}
    </div>
  );

  const header = (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-lavender-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-plum dark:bg-stone-800 dark:text-lavender">
          {video.Category?.name || "Video"}
        </span>
        {duration && <span className="text-xs font-medium text-stone-500 dark:text-stone-400">{duration}</span>}
        {completed ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            Selesai ditonton
          </span>
        ) : initialWatchedSeconds > 0 ? (
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">Sedang ditonton</span>
        ) : null}
      </div>
      <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl dark:text-white">{video.title}</h1>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={toggleLike}
          aria-pressed={liked}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
            liked ? "bg-rose-500 text-white hover:bg-rose-600" : "border border-stone-200 bg-white text-stone-700 hover:border-ink dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
          }`}
        >
          <svg className={`h-4 w-4 ${liked ? "fill-current" : "fill-none"}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
          </svg>
          {likeCount > 0 ? likeCount : ""} Suka
        </button>
        <button
          type="button"
          onClick={toggleBookmark}
          aria-pressed={bookmarked}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
            bookmarked ? "bg-ink text-white dark:bg-white dark:text-ink" : "border border-stone-200 bg-white text-stone-700 hover:border-ink dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
          }`}
        >
          <svg className={`h-4 w-4 ${bookmarked ? "fill-current" : "fill-none"}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
          </svg>
          {bookmarked ? "Tersimpan" : "Simpan"}
        </button>
        <button
          type="button"
          onClick={share}
          className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:border-ink transition-colors dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
          </svg>
          Bagikan
        </button>
        {youtubeId && (
          <a href={video.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium text-stone-500 hover:text-rose-600">
            Buka di YouTube ↗
          </a>
        )}
      </div>
    </div>
  );

  const details = (
    <div className="space-y-6">
      {video.description && <p className="whitespace-pre-wrap text-base leading-relaxed text-stone-600 dark:text-stone-300">{video.description}</p>}
      {video.toolsNeeded.length > 0 && (
        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500 dark:text-stone-400">Yang kamu butuhkan</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {video.toolsNeeded.map((tool, i) => (
              <li key={i} className="rounded-full bg-lavender-soft px-3 py-1.5 text-sm font-medium text-plum dark:bg-stone-800 dark:text-lavender">
                {tool}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const notes = (
    <section className="rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Catatan pribadi</h2>
        <span className="text-xs text-stone-400">Hanya kamu yang bisa melihat</span>
      </div>
      <form onSubmit={addNote} className="mt-4">
        <textarea className={`${inputCls} min-h-[90px]`} placeholder="Tulis langkah penting atau takaran yang mau kamu ingat…" value={newNote} maxLength={NOTE_MAX} onChange={(e) => setNewNote(e.target.value)} />
        <button
          type="submit"
          disabled={!newNote.trim() || isPending}
          className="mt-2 w-full rounded-full bg-ink py-2.5 text-sm font-semibold text-white hover:bg-plum transition-colors disabled:opacity-40 dark:bg-white dark:text-ink"
        >
          Simpan catatan
        </button>
      </form>
      <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
        {initialNotes.length === 0 ? (
          <li className="py-4 text-center text-sm text-stone-400">Belum ada catatan.</li>
        ) : (
          initialNotes.map((n) => (
            <li key={n.id} className="group relative rounded-2xl bg-mist p-4 pr-10 dark:bg-stone-950">
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-700 dark:text-stone-300">{n.content}</p>
              <button
                type="button"
                onClick={() => deleteNote(n.id)}
                aria-label="Hapus catatan"
                className="absolute right-3 top-3 text-stone-400 opacity-100 hover:text-rose-500 md:opacity-0 md:group-hover:opacity-100"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
              </button>
            </li>
          ))
        )}
      </ul>
    </section>
  );

  const renderComment = (c: Comment, isReply = false) => (
    <div key={c.id} className={`group relative flex gap-3 ${isReply ? "ml-10 mt-3 sm:ml-12" : ""}`}>
      <span className="relative h-9 w-9 flex-shrink-0 overflow-hidden rounded-full bg-lavender-soft dark:bg-stone-800">
        {c.User.avatar ? (
          <Image src={`/avatar/${c.User.avatar}`} alt="" fill sizes="36px" className="object-contain p-0.5" />
        ) : (
          <span className="grid h-full w-full place-items-center text-sm font-semibold text-plum">{c.User.name.charAt(0)}</span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-md bg-white px-4 py-3 dark:bg-stone-900">
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate text-sm font-semibold">{c.User.name}</p>
            <p className="whitespace-nowrap text-[11px] text-stone-400">
              {new Date(c.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
            </p>
          </div>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-600 dark:text-stone-300">{c.content}</p>
        </div>
        <div className="mt-1.5 flex gap-4 px-2 text-xs font-medium text-stone-500">
          {!isReply && (
            <button type="button" onClick={() => { setReplyingTo(replyingTo === c.id ? null : c.id); setReplyContent(""); }} className="hover:text-plum">
              {replyingTo === c.id ? "Batal" : "Balas"}
            </button>
          )}
          {(userId === c.userId || isAdmin) && (
            <button type="button" onClick={() => deleteComment(c.id)} className="hover:text-rose-600">
              {userId === c.userId ? "Hapus" : "Hapus (admin)"}
            </button>
          )}
        </div>
        {replyingTo === c.id && !isReply && (
          <form onSubmit={(e) => { e.preventDefault(); submitComment(replyContent, c.id); }} className="mt-3">
            <textarea autoFocus className={`${inputCls} min-h-[70px]`} placeholder={`Balas ${c.User.name}…`} value={replyContent} maxLength={COMMENT_MAX} onChange={(e) => setReplyContent(e.target.value)} />
            <div className="mt-2 flex justify-end">
              <button type="submit" disabled={!replyContent.trim() || isPending} className="rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white hover:bg-plum disabled:opacity-40 dark:bg-white dark:text-ink">
                Kirim balasan
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  const comments = (
    <section>
      <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
        Diskusi komunitas
        <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-sm text-plum dark:bg-stone-800 dark:text-lavender">{initialComments.length}</span>
      </h2>
      <form onSubmit={(e) => { e.preventDefault(); submitComment(newComment); }} className="mt-4">
        <textarea className={`${inputCls} min-h-[100px]`} placeholder="Punya pertanyaan atau tips? Tulis di sini…" value={newComment} maxLength={COMMENT_MAX} onChange={(e) => setNewComment(e.target.value)} />
        <div className="mt-2 flex justify-end">
          <button type="submit" disabled={!newComment.trim() || isPending} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-plum transition-colors disabled:opacity-40 dark:bg-white dark:text-ink">
            Kirim komentar
          </button>
        </div>
      </form>
      <div className="mt-6 space-y-5">
        {topLevel.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-300 py-8 text-center text-sm text-stone-500 dark:border-stone-700">Jadilah yang pertama berdiskusi.</p>
        ) : (
          topLevel.map((c) => (
            <div key={`t-${c.id}`}>
              {renderComment(c)}
              {replies[c.id]?.map((r) => renderComment(r, true))}
            </div>
          ))
        )}
      </div>
    </section>
  );

  const relatedBlock =
    related.length > 0 ? (
      <section>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Video lainnya</h2>
        <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:-mx-10 md:px-10">
          <div className="flex w-max snap-x gap-3 sm:gap-4">
            {related.map((r) => (
              <div key={r.id} className={`snap-start ${isVerticalVideo(r) ? "w-[44vw] max-w-[190px] sm:w-[180px]" : "w-[280px]"}`}>
                <VideoCard video={r} />
              </div>
            ))}
          </div>
        </div>
      </section>
    ) : null;

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/dashboard/videos" className="group mb-6 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-ink dark:text-stone-400 dark:hover:text-white">
        <svg className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" /></svg>
        Pustaka video
      </Link>

      {vertical ? (
        <div className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-12">
          <div className="lg:sticky lg:top-6 lg:self-start">{player}</div>
          <div className="space-y-8">
            {header}
            {details}
            {notes}
            {comments}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {player}
          <div className="grid gap-8 lg:grid-cols-3 lg:gap-12">
            <div className="space-y-8 lg:col-span-2">
              {header}
              {details}
              {comments}
            </div>
            <div className="lg:sticky lg:top-6 lg:self-start">{notes}</div>
          </div>
        </div>
      )}

      {relatedBlock && <div className="mt-14 border-t border-stone-200/80 pt-10 dark:border-stone-800">{relatedBlock}</div>}
    </div>
  );
}
