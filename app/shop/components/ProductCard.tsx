"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { useCart } from "../CartContext";
import { discountPercent, formatRupiah, formatSold, type ShopProduct } from "../../../lib/shop";

export function Stars({ rating, className = "" }: { rating: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <svg className="h-3.5 w-3.5 text-amber-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.3 4.01a1 1 0 0 0 .95.69h4.21c.97 0 1.37 1.24.59 1.81l-3.4 2.47a1 1 0 0 0-.37 1.12l1.3 4.01c.3.92-.75 1.69-1.54 1.12l-3.4-2.47a1 1 0 0 0-1.18 0l-3.4 2.47c-.79.57-1.84-.2-1.54-1.12l1.3-4.01a1 1 0 0 0-.37-1.12L2.4 9.44c-.78-.57-.38-1.81.59-1.81h4.2a1 1 0 0 0 .96-.69l1.3-4.01Z" />
      </svg>
      <span className="font-semibold text-ink dark:text-white">{rating.toFixed(1)}</span>
    </span>
  );
}

export default function ProductCard({ product, badge }: { product: ShopProduct; badge?: string }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const off = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.stock <= 0;

  const handleAdd = () => {
    if (soldOut) return;
    add({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      stock: product.stock,
      weight: product.weight,
      quantity: 1,
    });
    setAdded(true);
    toast.success("Ditambahkan ke keranjang", {
      description: product.name,
      action: { label: "Lihat", onClick: () => (window.location.href = "/shop/cart") },
    });
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/70 bg-white transition-shadow hover:shadow-xl hover:shadow-plum/10 dark:border-stone-800 dark:bg-stone-900">
      <Link href={`/shop/${product.slug}`} className="flex flex-1 flex-col">
      <div className="relative aspect-square overflow-hidden bg-lavender-soft dark:bg-stone-800">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          unoptimized
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={`object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${soldOut ? "opacity-50 grayscale" : ""}`}
        />
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {off && <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">-{off}%</span>}
          {badge && <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">{badge}</span>}
        </div>
        {soldOut && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/85 py-1.5 text-center text-xs font-semibold uppercase tracking-wider text-white">Stok habis</span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3 pt-3 sm:px-4 sm:pt-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">{product.category}</p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-ink sm:text-[15px] dark:text-white">{product.name}</h3>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-bold text-ink sm:text-lg dark:text-white">{formatRupiah(product.price)}</span>
          {off && <span className="text-xs text-stone-400 line-through">{formatRupiah(product.compareAtPrice!)}</span>}
        </div>

        {(product.rating || product.soldCount > 0) && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
            {product.rating ? <Stars rating={product.rating} /> : null}
            {product.rating && product.soldCount > 0 ? <span aria-hidden="true">·</span> : null}
            {product.soldCount > 0 && <span>{formatSold(product.soldCount)} terjual di Shopee</span>}
          </p>
        )}

        {product.highlights.length > 0 && (
          <div className="mt-2.5 hidden flex-wrap gap-1 sm:flex">
            {product.highlights.slice(0, 2).map((h) => (
              <span key={h} className="rounded-md bg-mist px-1.5 py-0.5 text-[11px] font-medium text-plum dark:bg-stone-800 dark:text-lavender">
                {h}
              </span>
            ))}
          </div>
        )}

      </div>
      </Link>
      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        <button
          type="button"
          onClick={handleAdd}
          disabled={soldOut}
          className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold transition-colors ${
            soldOut
              ? "cursor-not-allowed bg-stone-100 text-stone-400 dark:bg-stone-800"
              : added
                ? "bg-emerald-600 text-white"
                : "bg-ink text-white hover:bg-plum dark:bg-white dark:text-ink dark:hover:bg-lavender"
          }`}
        >
          {soldOut ? "Stok habis" : added ? "✓ Ditambahkan" : "+ Keranjang"}
        </button>
      </div>
    </div>
  );
}
