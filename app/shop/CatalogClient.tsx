"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ProductCard from "./components/ProductCard";
import { PRODUCT_CATEGORIES, discountPercent, type ShopProduct } from "../../lib/shop";

type Sort = "BEST" | "NEWEST" | "PRICE_ASC" | "PRICE_DESC" | "DISCOUNT";

const SORTS: { value: Sort; label: string }[] = [
  { value: "BEST", label: "Terlaris" },
  { value: "NEWEST", label: "Terbaru" },
  { value: "DISCOUNT", label: "Diskon terbesar" },
  { value: "PRICE_ASC", label: "Harga terendah" },
  { value: "PRICE_DESC", label: "Harga tertinggi" },
];

const TRUST = [
  { title: "100% original", text: "Langsung dari Cleanova", icon: "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" },
  { title: "Plant-based", text: "0% alkohol & amonia", icon: "M12 3c-1.5 3-6 5.5-6 10a6 6 0 0 0 12 0c0-4.5-4.5-7-6-10Zm0 0v18" },
  { title: "Kirim ke seluruh Indonesia", text: "Ongkir dihitung otomatis", icon: "M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" },
  { title: "Pembayaran aman", text: "Diproses lewat Midtrans", icon: "M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" },
];

export default function CatalogClient({ products, shopeeUrl, tiktokShopUrl }: { products: ShopProduct[]; shopeeUrl: string; tiktokShopUrl: string }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("");
  const [sort, setSort] = useState<Sort>("BEST");

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of products) map[p.category] = (map[p.category] ?? 0) + 1;
    return map;
  }, [products]);
  const categories = [...PRODUCT_CATEGORIES.filter((c) => counts[c]), ...Object.keys(counts).filter((c) => !PRODUCT_CATEGORIES.includes(c as (typeof PRODUCT_CATEGORIES)[number]))];

  // Tiga produk terlaris mendapat label.
  const bestIds = useMemo(
    () => new Set([...products].filter((p) => p.soldCount > 0).sort((a, b) => b.soldCount - a.soldCount).slice(0, 3).map((p) => p.id)),
    [products]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)));
    const byDiscount = (p: ShopProduct) => discountPercent(p.price, p.compareAtPrice) ?? 0;
    switch (sort) {
      case "BEST":
        return list.sort((a, b) => b.soldCount - a.soldCount);
      case "PRICE_ASC":
        return list.sort((a, b) => a.price - b.price);
      case "PRICE_DESC":
        return list.sort((a, b) => b.price - a.price);
      case "DISCOUNT":
        return list.sort((a, b) => byDiscount(b) - byDiscount(a));
      default:
        return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
  }, [products, query, category, sort]);

  const chip = (active: boolean) =>
    `inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      active ? "bg-ink text-white dark:bg-white dark:text-ink" : "border border-stone-200 bg-white text-stone-700 hover:border-ink dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
    }`;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-10">
      {/* Banner */}
      <section className="relative overflow-hidden rounded-[1.75rem] bg-lavender-soft dark:bg-stone-900">
        <div className="grid items-center gap-6 md:grid-cols-2">
          <div className="relative z-10 p-6 sm:p-10 lg:p-14">
            <p className="eyebrow text-amber-700 dark:text-amber-300">Cleanova Official Store</p>
            <h1 className="display mt-4 text-4xl sm:text-5xl lg:text-6xl text-ink dark:text-white">
              Rawat perhiasan,
              <span className="block font-serif italic font-normal tracking-tight text-plum dark:text-lavender">kinclong dalam 10 menit.</span>
            </h1>
            <p className="mt-4 max-w-md text-stone-600 dark:text-stone-300">Pembersih plant-based, paket hemat, gift box, dan aksesori perawatan — langsung dari brand-nya.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href="#katalog" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-plum transition-colors dark:bg-white dark:text-ink">
                Belanja sekarang
              </a>
              <button type="button" onClick={() => { setCategory("Paket Hemat"); document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth" }); }} className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/70 px-6 py-3 text-sm font-semibold text-ink hover:border-ink transition-colors dark:border-stone-700 dark:bg-transparent dark:text-white">
                Lihat paket hemat
              </button>
            </div>
          </div>
          <div className="relative h-64 md:h-full md:min-h-[420px]">
            <Image src="/media/still-silver-chain.jpg" alt="Natural Jewelry Wash bersama perhiasan perak" fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-lavender-soft/70 via-transparent to-transparent md:bg-gradient-to-r md:from-lavender-soft md:via-lavender-soft/20 md:to-transparent dark:from-stone-900" />
          </div>
        </div>
      </section>

      {/* Jaminan */}
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {TRUST.map((t) => (
          <li key={t.title} className="flex items-center gap-3 rounded-2xl border border-stone-200/70 bg-white p-3 sm:p-4 dark:border-stone-800 dark:bg-stone-900">
            <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-lavender-soft text-plum dark:bg-stone-800 dark:text-lavender">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d={t.icon} /></svg>
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">{t.title}</span>
              <span className="block text-xs text-stone-500 dark:text-stone-400">{t.text}</span>
            </span>
          </li>
        ))}
      </ul>

      {/* Katalog */}
      <section id="katalog" className="scroll-mt-24 pt-12">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="display text-3xl sm:text-4xl text-ink dark:text-white">
            Semua <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">produk</span>
          </h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative block sm:w-72">
              <span className="sr-only">Cari produk</span>
              <svg className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" /></svg>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari produk…" className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-11 pr-4 text-sm focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60 dark:border-stone-700 dark:bg-stone-900" />
            </label>
            <label className="relative">
              <span className="sr-only">Urutkan</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="w-full appearance-none rounded-full border border-stone-200 bg-white py-2.5 pl-4 pr-10 text-sm font-medium focus:border-amber-400 focus:outline-none dark:border-stone-700 dark:bg-stone-900 sm:w-auto">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" /></svg>
            </label>
          </div>
        </div>

        <nav aria-label="Kategori produk" className="-mx-4 mt-5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            <li>
              <button type="button" onClick={() => setCategory("")} className={chip(!category)}>
                Semua <span className={!category ? "text-white/60 dark:text-ink/50" : "text-stone-400"}>{products.length}</span>
              </button>
            </li>
            {categories.map((c) => (
              <li key={c}>
                <button type="button" onClick={() => setCategory(c)} className={chip(category === c)}>
                  {c} <span className={category === c ? "text-white/60 dark:text-ink/50" : "text-stone-400"}>{counts[c]}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {visible.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-stone-300 py-16 text-center dark:border-stone-700">
            <p className="font-semibold">Produk tidak ditemukan</p>
            <p className="mt-1 text-sm text-stone-500">Coba kata kunci lain atau pilih kategori “Semua”.</p>
            <button type="button" onClick={() => { setQuery(""); setCategory(""); }} className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-ink">
              Reset filter
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} badge={bestIds.has(p.id) ? "Terlaris" : undefined} />
            ))}
          </div>
        )}
      </section>

      {/* Marketplace lain */}
      <section className="mt-16 grid gap-3 sm:grid-cols-2">
        <a href={shopeeUrl} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-4 rounded-2xl bg-white p-5 transition-colors hover:bg-lavender-soft dark:bg-stone-900 dark:hover:bg-stone-800">
          <span>
            <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#ee4d2d]">Shopee Mall</span>
            <span className="mt-1 block font-semibold">Belanja juga di Official Shopee Store</span>
          </span>
          <span className="text-plum transition-transform group-hover:translate-x-1 dark:text-lavender">↗</span>
        </a>
        <a href={tiktokShopUrl} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-4 rounded-2xl bg-white p-5 transition-colors hover:bg-lavender-soft dark:bg-stone-900 dark:hover:bg-stone-800">
          <span>
            <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">TikTok Shop</span>
            <span className="mt-1 block font-semibold">Ikuti live & promo di TikTok Shop</span>
          </span>
          <span className="text-plum transition-transform group-hover:translate-x-1 dark:text-lavender">↗</span>
        </a>
      </section>

      <p className="mt-6 text-center text-xs text-stone-400">
        Rating & jumlah terjual diambil dari toko resmi Cleanova di Shopee. <Link href="/" className="underline underline-offset-2">Kembali ke beranda</Link>
      </p>
    </div>
  );
}
