import type { Badge, BadgeKey } from "../../../lib/badges";

const ICONS: Record<BadgeKey, string> = {
  "first-care": "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z",
  "on-time": "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  streak: "M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z",
  collector: "M20.25 7.5l-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0-3-3m3 3 3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z",
  "glow-star": "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z",
  loved: "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z",
  reviewer: "M16.862 4.487l1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10",
};

const GOLD = "linear-gradient(135deg,#f6e7bf 0%,#d1ad66 40%,#f8ebc6 60%,#b48a45 100%)";

/** Medali lencana: emas-plum bila didapat, abu-abu dengan cincin progres bila belum. */
export function BadgeMedal({ badge, size = 64 }: { badge: Badge; size?: number }) {
  const pct = badge.target ? badge.current / badge.target : 0;
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }} title={`${badge.title} — ${badge.description}`}>
      {badge.earned ? (
        <span className="absolute inset-0 rounded-full p-[3px] shadow-[0_8px_18px_-8px_rgba(74,42,122,0.7)]" style={{ background: GOLD }}>
          <span className="block h-full w-full rounded-full" style={{ background: "radial-gradient(120% 90% at 30% 10%, #6a44a8 0%, #4a2a7a 55%, #2a1748 100%)" }} />
        </span>
      ) : (
        <>
          <span className="absolute inset-[4px] rounded-full bg-stone-100 dark:bg-stone-800" />
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r={r} fill="none" strokeWidth="5" className="stroke-stone-200 dark:stroke-stone-700" />
            {pct > 0 && <circle cx="50" cy="50" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${pct * c} ${c}`} className="stroke-amber-500" />}
          </svg>
        </>
      )}
      <svg className={`relative ${badge.earned ? "text-[#f6e7bf]" : "text-stone-400 dark:text-stone-500"}`} style={{ width: size * 0.42, height: size * 0.42 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d={ICONS[badge.key]} />
      </svg>
    </span>
  );
}

export function BadgeGrid({ badges }: { badges: Badge[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {badges.map((b) => (
        <li key={b.key} className={`flex flex-col items-center rounded-3xl border p-4 text-center ${b.earned ? "border-amber-300/60 bg-white dark:border-amber-500/30 dark:bg-stone-900" : "border-stone-200/80 bg-white/60 dark:border-stone-800 dark:bg-stone-900/50"}`}>
          <BadgeMedal badge={b} />
          <p className={`mt-3 text-sm font-semibold ${b.earned ? "" : "text-stone-500"}`}>{b.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-stone-500">{b.description}</p>
          <p className={`mt-2 text-[11px] font-semibold uppercase tracking-wider ${b.earned ? "text-amber-700 dark:text-amber-300" : "text-stone-400"}`}>
            {b.earned ? "Didapat" : `${b.current} / ${b.target}`}
          </p>
        </li>
      ))}
    </ul>
  );
}
