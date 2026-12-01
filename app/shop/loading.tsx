export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10" aria-busy="true" aria-label="Memuat">
      <div className="h-64 animate-pulse rounded-[2rem] bg-lavender-soft dark:bg-stone-900" />
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-square animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
            <div className="h-4 w-3/4 animate-pulse rounded-full bg-stone-200 dark:bg-stone-800" />
            <div className="h-4 w-1/3 animate-pulse rounded-full bg-stone-200 dark:bg-stone-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
