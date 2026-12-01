/** Kerangka saat halaman Circle dimuat (tampil di dalam layout dashboard). */
export default function DashboardLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Memuat">
      <div className="space-y-3">
        <div className="h-3 w-28 animate-pulse rounded-full bg-stone-200 dark:bg-stone-800" />
        <div className="h-10 w-72 max-w-full animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="aspect-[4/5] animate-pulse rounded-[2rem] bg-stone-200 sm:aspect-[16/10] lg:col-span-8 lg:aspect-auto lg:h-[420px] dark:bg-stone-800" />
        <div className="space-y-4 lg:col-span-4">
          <div className="h-56 animate-pulse rounded-[2rem] bg-plum-deep/20 dark:bg-stone-800" />
          <div className="h-40 animate-pulse rounded-3xl bg-stone-200 dark:bg-stone-800" />
        </div>
      </div>
      <div className="flex gap-4 overflow-hidden">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-44 w-72 flex-shrink-0 animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
        ))}
      </div>
    </div>
  );
}
