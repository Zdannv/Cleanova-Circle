"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCart } from "../CartContext";
import ProductCard, { Stars } from "../components/ProductCard";
import { discountPercent, formatRupiah, formatSold, type ShopProduct } from "../../../lib/shop";

export default function ProductDetailClient({ product, related, perk = null, children }: { product: ShopProduct; related: ShopProduct[]; perk?: { kind: "mine" | "guest"; text: string } | null; children?: React.ReactNode }) {
  const router = useRouter();
  const { add, items } = useCart();
  const images = [product.imageUrl, ...product.gallery].filter(Boolean);
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);

  const inCart = items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const maxQty = Math.max(0, product.stock - inCart);
  const soldOut = product.stock <= 0;
  const off = discountPercent(product.price, product.compareAtPrice);

  const addToCart = (goToCart: boolean) => {
    if (soldOut || qty < 1) return;
    if (qty > maxQty) {
      toast.error(maxQty === 0 ? "Semua stok sudah ada di keranjangmu." : `Stok tersisa ${maxQty} lagi.`);
      return;
    }
    add({ productId: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, stock: product.stock, weight: product.weight, quantity: qty });
    if (goToCart) router.push("/shop/cart");
    else toast.success("Ditambahkan ke keranjang", { description: `${qty} × ${product.name}`, action: { label: "Lihat", onClick: () => router.push("/shop/cart") } });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-stone-500">
        <Link href="/shop" className="hover:text-ink dark:hover:text-white">Toko</Link>
        <span aria-hidden="true">/</span>
        <span>{product.category}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        {/* Galeri */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-lavender-soft dark:bg-stone-800">
            <Image key={images[active]} src={images[active]} alt={product.name} fill priority unoptimized={images[active].startsWith("http")} sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover animate-rise" />
            {off && <span className="absolute left-4 top-4 rounded-full bg-rose-600 px-3 py-1 text-sm font-bold text-white">-{off}%</span>}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Foto ${i + 1}`}
                  aria-current={i === active}
                  className={`relative h-20 w-20 overflow-hidden rounded-xl bg-lavender-soft transition-all ${i === active ? "ring-2 ring-plum ring-offset-2 dark:ring-lavender dark:ring-offset-stone-950" : "opacity-70 hover:opacity-100"}`}
                >
                  <Image src={src} alt="" fill unoptimized={src.startsWith("http")} sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="eyebrow text-amber-700 dark:text-amber-300">{product.category}</p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl dark:text-white">{product.name}</h1>

          {(product.rating || product.soldCount > 0) && (
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
              {product.rating ? <Stars rating={product.rating} /> : null}
              {product.rating && product.soldCount > 0 ? <span aria-hidden="true">·</span> : null}
              {product.soldCount > 0 && <span>{formatSold(product.soldCount)} terjual di Shopee</span>}
            </p>
          )}

          <div className="mt-6 rounded-2xl bg-lavender-soft/70 p-5 dark:bg-stone-900">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-bold tracking-tight text-ink dark:text-white">{formatRupiah(product.price)}</span>
              {off && (
                <>
                  <span className="text-base text-stone-400 line-through">{formatRupiah(product.compareAtPrice!)}</span>
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">Hemat {formatRupiah(product.compareAtPrice! - product.price)}</span>
                </>
              )}
            </div>
            {perk && (
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-plum/10 pt-3 text-sm text-plum dark:border-white/10 dark:text-lavender">
                <svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" /></svg>
                {perk.kind === "mine" ? (
                  <span><b>{perk.text}</b> — terpasang otomatis di keranjang.</span>
                ) : (
                  <span>
                    Member Cleanova Circle: <b>{perk.text}</b>.{" "}
                    <Link href={`/register?callbackUrl=/shop/${product.slug}`} className="font-semibold underline underline-offset-4">Daftar gratis</Link>
                  </span>
                )}
              </p>
            )}
          </div>

          {product.highlights.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {product.highlights.map((h) => (
                <li key={h} className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200">
                  <svg className="h-3.5 w-3.5 text-plum dark:text-lavender" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                  {h}
                </li>
              ))}
            </ul>
          )}

          {/* Jumlah & tombol */}
          <div className="mt-7 space-y-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-stone-600 dark:text-stone-300">Jumlah</span>
              <div className="inline-flex items-center rounded-full border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-900">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1 || soldOut} aria-label="Kurangi" className="grid h-11 w-11 place-items-center text-lg disabled:opacity-30">−</button>
                <input
                  aria-label="Jumlah"
                  inputMode="numeric"
                  value={qty}
                  onChange={(e) => {
                    const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
                    setQty(Number.isFinite(n) ? Math.max(1, Math.min(n, Math.max(1, maxQty))) : 1);
                  }}
                  className="w-12 bg-transparent text-center font-semibold focus:outline-none"
                  disabled={soldOut}
                />
                <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, maxQty), q + 1))} disabled={qty >= maxQty || soldOut} aria-label="Tambah" className="grid h-11 w-11 place-items-center text-lg disabled:opacity-30">+</button>
              </div>
              <span className="text-sm text-stone-500">{soldOut ? "Stok habis" : `Stok ${product.stock}`}</span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => addToCart(false)} disabled={soldOut} className="rounded-full border border-ink py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white dark:text-white dark:hover:bg-white dark:hover:text-ink">
                + Keranjang
              </button>
              <button type="button" onClick={() => addToCart(true)} disabled={soldOut} className="rounded-full bg-ink py-3.5 text-sm font-semibold text-white transition-colors hover:bg-plum disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-ink dark:hover:bg-lavender">
                Beli sekarang
              </button>
            </div>
            {inCart > 0 && <p className="text-xs text-stone-500">Sudah ada {inCart} di keranjangmu.</p>}
          </div>

          {/* Info pengiriman */}
          <dl className="mt-8 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <dt className="text-xs text-stone-500">Pengiriman</dt>
              <dd className="mt-1 font-semibold">Ongkir dihitung saat checkout</dd>
            </div>
            <div className="rounded-2xl border border-stone-200/80 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <dt className="text-xs text-stone-500">Berat</dt>
              <dd className="mt-1 font-semibold">± {product.weight >= 1000 ? `${(product.weight / 1000).toLocaleString("id-ID")} kg` : `${product.weight} g`}</dd>
            </div>
          </dl>

          <section className="mt-8 border-t border-stone-200/80 pt-8 dark:border-stone-800">
            <h2 className="text-lg font-semibold">Deskripsi</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-stone-600 dark:text-stone-300">
              {product.description.split(/\n{2,}/).map((para, i) => (
                <p key={i} className="whitespace-pre-line">{para}</p>
              ))}
            </div>
          </section>
        </div>
      </div>

      {children}

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="display text-3xl text-ink dark:text-white">
            Kamu mungkin <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">suka</span>
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Bar beli di HP */}
      {!soldOut && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 p-3 backdrop-blur lg:hidden dark:border-stone-800 dark:bg-stone-900/95">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-stone-500">{product.name}</p>
              <p className="font-bold">{formatRupiah(product.price * qty)}</p>
            </div>
            <button type="button" onClick={() => addToCart(false)} className="rounded-full border border-ink px-4 py-3 text-sm font-semibold dark:border-white">+ Keranjang</button>
            <button type="button" onClick={() => addToCart(true)} className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-white dark:text-ink">Beli</button>
          </div>
        </div>
      )}
    </div>
  );
}
