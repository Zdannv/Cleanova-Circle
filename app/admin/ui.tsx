// Komponen UI bersama untuk Admin Panel.
import Link from "next/link";

export const inputCls =
  "w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60 disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:text-white dark:focus:ring-amber-900/40";

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-plum disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-ink dark:hover:bg-lavender",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-full border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300",
  ghost:
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-ink disabled:opacity-50 dark:text-stone-300 dark:hover:bg-stone-800",
  /** Tombol kecil untuk baris aksi yang padat (kartu/tabel). */
  mini: "inline-flex items-center justify-center whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold text-stone-600 transition-colors hover:bg-stone-100 hover:text-ink disabled:opacity-40 dark:text-stone-300 dark:hover:bg-stone-800",
  icon: "grid h-9 w-9 place-items-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-ink disabled:opacity-40 dark:hover:bg-stone-800",
};

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink dark:text-white">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-stone-500 dark:text-stone-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className = "",
  id,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-24 rounded-2xl border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900 ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 px-5 py-4 dark:border-stone-800 sm:px-6">
          <div>
            {title && <h2 className="font-semibold text-ink dark:text-white">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-stone-700 dark:text-stone-300">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs leading-relaxed text-stone-400">{hint}</p>}
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "brand" | "success" | "warning" | "danger" | "info" }) {
  const tones = {
    neutral: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300",
    brand: "bg-lavender-soft text-plum dark:bg-amber-900/40 dark:text-lavender",
    success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    warning: "bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    danger: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
    info: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}

/** Saklar on/off berbasis checkbox (bisa dipakai di form biasa). */
export function Switch({
  name,
  checked,
  defaultChecked,
  onChange,
  label,
  description,
}: {
  name?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-stone-200 bg-mist/60 px-4 py-3 dark:border-stone-700 dark:bg-stone-950/40">
      <span>
        <span className="block text-sm font-medium text-ink dark:text-white">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-stone-500 dark:text-stone-400">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex flex-shrink-0">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          defaultChecked={defaultChecked}
          onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
          className="peer sr-only"
        />
        <span className="h-6 w-11 rounded-full bg-stone-300 transition-colors peer-checked:bg-plum peer-focus-visible:ring-4 peer-focus-visible:ring-amber-200 dark:bg-stone-700 dark:peer-checked:bg-lavender" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function StatCard({ label, value, hint, href }: { label: string; value: string | number; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-ink dark:text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-400">{hint}</p>}
    </>
  );
  const cls = "block rounded-2xl border border-stone-200/80 bg-white p-5 transition-colors dark:border-stone-800 dark:bg-stone-900";
  return href ? (
    <Link href={href} className={`${cls} hover:border-plum/40`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function EmptyRow({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-stone-300 px-6 py-12 text-center text-sm text-stone-500 dark:border-stone-700">{children}</div>;
}
