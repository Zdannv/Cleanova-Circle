export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <div className="mb-8 space-y-2">
        <div className="h-8 w-48 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-full bg-stone-200 dark:bg-stone-800" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
        ))}
      </div>
      <div className="mt-4 h-72 animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}
