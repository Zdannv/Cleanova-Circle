"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { addProductAction, updateProductAction, deleteProductAction, setProductActiveAction, type ActionResult } from "./actions";
import MediaUploadField from "../MediaUploadField";
import { AdminPageHeader, Badge, EmptyRow, Field, StatCard, Switch, btn, inputCls } from "../ui";
import { PRODUCT_CATEGORIES, discountPercent, formatRupiah } from "../../../lib/shop";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  weight: number;
  imageUrl: string;
  gallery: string[];
  category: string;
  highlights: string[];
  soldCount: number;
  rating: number | null;
  isActive: boolean;
  createdAt: Date;
};

type Draft = {
  name: string;
  description: string;
  imageUrl: string;
  gallery: string[];
  price: string;
  compareAtPrice: string;
  stock: string;
  weight: string;
  category: string;
  highlights: string;
  soldCount: string;
  rating: string;
  isActive: boolean;
};

const empty: Draft = {
  name: "",
  description: "",
  imageUrl: "",
  gallery: [],
  price: "",
  compareAtPrice: "",
  stock: "50",
  weight: "250",
  category: "Pembersih",
  highlights: "",
  soldCount: "0",
  rating: "",
  isActive: true,
};

const toDraft = (p: Product): Draft => ({
  name: p.name,
  description: p.description,
  imageUrl: p.imageUrl,
  gallery: p.gallery,
  price: String(p.price),
  compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : "",
  stock: String(p.stock),
  weight: String(p.weight),
  category: p.category,
  highlights: p.highlights.join(", "),
  soldCount: String(p.soldCount),
  rating: p.rating !== null ? String(p.rating) : "",
  isActive: p.isActive,
});

const digits = (v: string) => v.replace(/\D/g, "");
const handle = (res: ActionResult, ok: string) => {
  if (res.ok) toast.success(ok);
  else toast.error(res.error);
  return res.ok;
};

export default function ProductsClient({ products }: { products: Product[]; adminName?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<Draft>(empty);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const categories = useMemo(() => Array.from(new Set([...PRODUCT_CATEGORIES, ...products.map((p) => p.category)])), [products]);
  const filtered = products.filter((p) => (!category || p.category === category) && (!query.trim() || p.name.toLowerCase().includes(query.trim().toLowerCase())));

  const active = products.filter((p) => p.isActive).length;
  const lowStock = products.filter((p) => p.isActive && p.stock <= 5).length;
  const off = discountPercent(Number(d.price) || 0, Number(d.compareAtPrice) || null);

  const openCreate = () => {
    setEditing(null);
    setD(empty);
    setOpen(true);
  };
  const openEdit = (p: Product) => {
    setEditing(p);
    setD(toDraft(p));
    setOpen(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    (Object.keys(d) as (keyof Draft)[]).forEach((k) => fd.set(k, k === "gallery" ? JSON.stringify(d.gallery.filter(Boolean)) : String(d[k])));
    startTransition(async () => {
      const res = editing ? await updateProductAction(editing.id, fd) : await addProductAction(fd);
      if (handle(res, editing ? "Produk diperbarui." : "Produk ditambahkan.")) {
        setOpen(false);
        router.refresh();
      }
    });
  };

  const remove = (p: Product) => {
    if (!confirm(`Hapus "${p.name}"? Jika pernah dipesan, produk hanya dinonaktifkan agar riwayat pesanan tetap utuh.`)) return;
    startTransition(async () => {
      if (handle(await deleteProductAction(p.id), "Produk dihapus.")) {
        if (editing?.id === p.id) setOpen(false);
        router.refresh();
      }
    });
  };

  return (
    <div className="relative">
      <AdminPageHeader
        title="Produk"
        description="Produk yang dijual di Toko Cleanova. Rating & jumlah terjual tampil dengan label “di Shopee”."
        actions={
          <>
            <Link href="/shop" target="_blank" className={btn.secondary}>Lihat toko ↗</Link>
            <button type="button" onClick={openCreate} className={btn.primary}>+ Tambah produk</button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-3">
        <StatCard label="Total produk" value={products.length} />
        <StatCard label="Aktif di toko" value={active} />
        <StatCard label="Stok menipis (≤5)" value={lowStock} />
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama produk…" className={`${inputCls} sm:max-w-xs`} aria-label="Cari produk" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} sm:max-w-[200px]`} aria-label="Filter kategori">
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <p className="self-center text-sm text-stone-500 sm:ml-auto">{filtered.length} produk</p>
      </div>

      {filtered.length === 0 ? (
        <EmptyRow>{products.length === 0 ? "Belum ada produk." : "Tidak ada produk yang cocok."}</EmptyRow>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900">
          {filtered.map((p) => {
            const pct = discountPercent(p.price, p.compareAtPrice);
            return (
              <li key={p.id} className={`flex items-center gap-4 border-b border-stone-100 p-3 last:border-0 dark:border-stone-800 sm:p-4 ${p.isActive ? "" : "opacity-60"}`}>
                <button type="button" onClick={() => openEdit(p)} className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-lavender-soft" aria-label={`Edit ${p.name}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.imageUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                </button>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => openEdit(p)} className="block max-w-full text-left">
                    <p className="line-clamp-1 font-semibold hover:text-plum dark:hover:text-lavender">{p.name}</p>
                  </button>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                    <Badge tone="brand">{p.category}</Badge>
                    <span className="font-semibold text-ink dark:text-white">{formatRupiah(p.price)}</span>
                    {pct && <span className="text-rose-600">-{pct}%</span>}
                    <span className={p.stock <= 5 ? "font-semibold text-rose-600" : ""}>Stok {p.stock}</span>
                    {p.soldCount > 0 && <span>{p.soldCount.toLocaleString("id-ID")} terjual</span>}
                  </div>
                </div>
                <div className="flex flex-shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => startTransition(async () => { if (handle(await setProductActiveAction(p.id, !p.isActive), p.isActive ? "Produk disembunyikan." : "Produk ditampilkan.")) router.refresh(); })}
                    className={`hidden rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex ${p.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" : "border border-stone-200 text-stone-500 dark:border-stone-700"}`}
                  >
                    {p.isActive ? "● Aktif" : "○ Nonaktif"}
                  </button>
                  <Link href={`/shop/${p.slug}`} target="_blank" className={`${btn.mini} hidden md:inline-flex`}>Lihat ↗</Link>
                  <button type="button" onClick={() => openEdit(p)} className={btn.ghost}>Edit</button>
                  <button type="button" onClick={() => remove(p)} disabled={isPending} className={`${btn.icon} hover:text-rose-600`} aria-label={`Hapus ${p.name}`}>
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={editing ? "Edit produk" : "Tambah produk"}>
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <form onSubmit={save} className="absolute inset-y-0 right-0 flex w-full max-w-3xl flex-col bg-mist shadow-2xl dark:bg-stone-950">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="text-lg font-semibold">{editing ? "Edit produk" : "Tambah produk"}</h2>
              <button type="button" onClick={() => setOpen(false)} className={btn.icon} aria-label="Tutup panel">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <div className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
                <div className="space-y-4">
                  <MediaUploadField label="Foto utama" accept="image" folder="products" aspect="aspect-square" value={d.imageUrl} onChange={(v) => set("imageUrl", v)} />
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-medium text-stone-700 dark:text-stone-300">Foto tambahan</span>
                      {d.gallery.length < 8 && (
                        <button type="button" onClick={() => set("gallery", [...d.gallery, ""])} className="text-xs font-semibold text-plum dark:text-lavender">+ Tambah</button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {d.gallery.map((g, i) => (
                        <div key={i} className="space-y-1">
                          <MediaUploadField
                            label={`Foto ${i + 2}`}
                            accept="image"
                            folder="products"
                            aspect="aspect-square"
                            hint=" "
                            value={g}
                            onChange={(v) => set("gallery", d.gallery.map((x, j) => (j === i ? v : x)))}
                          />
                          <button type="button" onClick={() => set("gallery", d.gallery.filter((_, j) => j !== i))} className="text-[11px] font-semibold text-rose-600">Hapus slot</button>
                        </div>
                      ))}
                    </div>
                    {d.gallery.length === 0 && <p className="text-xs text-stone-400">Opsional — tampil sebagai thumbnail di halaman produk.</p>}
                  </div>
                </div>

                <div className="space-y-5">
                  <Field label="Nama produk" htmlFor="p-name">
                    <input id="p-name" value={d.name} onChange={(e) => set("name", e.target.value)} required className={inputCls} placeholder="Mis. Natural Jewelry Wash 130 ml" />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Kategori" htmlFor="p-cat">
                      <input id="p-cat" list="product-categories" value={d.category} onChange={(e) => set("category", e.target.value)} className={inputCls} />
                      <datalist id="product-categories">
                        {categories.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </Field>
                    <Field label="Highlight" htmlFor="p-hl" hint="Pisahkan dengan koma (maks. 6).">
                      <input id="p-hl" value={d.highlights} onChange={(e) => set("highlights", e.target.value)} className={inputCls} placeholder="Aman untuk kulit, Ramah lingkungan" />
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Harga jual (Rp)" htmlFor="p-price">
                      <input id="p-price" inputMode="numeric" value={d.price} onChange={(e) => set("price", digits(e.target.value))} required className={inputCls} placeholder="74250" />
                    </Field>
                    <Field label="Harga coret (Rp)" htmlFor="p-cmp" hint={off ? `Tampil sebagai diskon ${off}%.` : "Opsional — isi jika sedang diskon."}>
                      <input id="p-cmp" inputMode="numeric" value={d.compareAtPrice} onChange={(e) => set("compareAtPrice", digits(e.target.value))} className={inputCls} placeholder="99000" />
                    </Field>
                    <Field label="Stok" htmlFor="p-stock">
                      <input id="p-stock" inputMode="numeric" value={d.stock} onChange={(e) => set("stock", digits(e.target.value))} className={inputCls} />
                    </Field>
                    <Field label="Berat (gram)" htmlFor="p-weight" hint="Dipakai untuk menghitung ongkir.">
                      <input id="p-weight" inputMode="numeric" value={d.weight} onChange={(e) => set("weight", digits(e.target.value))} className={inputCls} />
                    </Field>
                    <Field label="Terjual (di Shopee)" htmlFor="p-sold">
                      <input id="p-sold" inputMode="numeric" value={d.soldCount} onChange={(e) => set("soldCount", digits(e.target.value))} className={inputCls} />
                    </Field>
                    <Field label="Rating (0–5)" htmlFor="p-rating" hint="Kosongkan bila belum ada.">
                      <input id="p-rating" inputMode="decimal" value={d.rating} onChange={(e) => set("rating", e.target.value.replace(/[^\d.,]/g, ""))} className={inputCls} placeholder="4.9" />
                    </Field>
                  </div>
                  <Field label="Deskripsi" htmlFor="p-desc" hint="Pisahkan paragraf dengan baris kosong.">
                    <textarea id="p-desc" rows={6} value={d.description} onChange={(e) => set("description", e.target.value)} className={`${inputCls} resize-y`} />
                  </Field>
                  <Switch label="Tampilkan di toko" description="Matikan untuk menyembunyikan tanpa menghapus." checked={d.isActive} onChange={(v) => set("isActive", v)} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-stone-200 bg-white px-5 py-4 dark:border-stone-800 dark:bg-stone-900">
              {editing ? <button type="button" onClick={() => remove(editing)} className={btn.danger} disabled={isPending}>Hapus</button> : <span />}
              <div className="flex gap-2">
                <button type="button" onClick={() => setOpen(false)} className={btn.secondary}>Batal</button>
                <button type="submit" disabled={isPending || !d.name.trim() || !d.imageUrl || !d.price} className={btn.primary}>
                  {isPending ? "Menyimpan…" : editing ? "Simpan perubahan" : "Tambah produk"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
