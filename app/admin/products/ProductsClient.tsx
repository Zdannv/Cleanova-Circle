"use client";

import { AdminPageHeader } from "../ui";
import { useState, useTransition, useRef } from "react";
import Image from "next/image";
import ImageUploadField from "../ImageUploadField";
import {
  addProductAction,
  updateProductAction,
  deleteProductAction,
} from "./actions";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  weight: number;
  imageUrl: string;
  isActive: boolean;
  createdAt: Date;
};

const formatRupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

export default function ProductsClient({
  products,
}: {
  products: Product[];
  adminName: string;
}) {
  const [editing, setEditing] = useState<Product | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<string>("");
  const [stock, setStock] = useState<string>("");
  const [weight, setWeight] = useState<string>("");
  const [imageUrl, setImageUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const resetForm = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setPrice("");
    setStock("");
    setWeight("");
    setImageUrl("");
    setIsActive(true);
    setErrorMsg(null);
    formRef.current?.reset();
  };

  const handleEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setDescription(p.description);
    setPrice(String(p.price));
    setStock(String(p.stock));
    setWeight(String(p.weight));
    setImageUrl(p.imageUrl);
    setIsActive(p.isActive);
    setErrorMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg("Nama produk wajib diisi.");
      return;
    }
    if (!imageUrl) {
      setErrorMsg("Gambar produk wajib diunggah.");
      return;
    }

    const fd = new FormData();
    fd.append("name", name.trim());
    fd.append("description", description.trim());
    fd.append("price", price || "0");
    fd.append("stock", stock || "0");
    fd.append("weight", weight || "500");
    fd.append("imageUrl", imageUrl);
    fd.append("isActive", isActive ? "true" : "false");

    startTransition(async () => {
      try {
        if (editing) {
          await updateProductAction(editing.id, fd);
        } else {
          await addProductAction(fd);
        }
        resetForm();
      } catch (err: any) {
        setErrorMsg(err?.message || "Gagal menyimpan produk.");
      }
    });
  };

  const handleDelete = (p: Product) => {
    if (!confirm(`Hapus produk "${p.name}"? Jika produk pernah dipesan, ia akan dinonaktifkan otomatis.`)) return;
    startTransition(async () => {
      try {
        if (editing?.id === p.id) resetForm();
        await deleteProductAction(p.id);
      } catch (err: any) {
        alert(err?.message || "Gagal menghapus produk.");
      }
    });
  };

  return (
    <div className="relative">
      <AdminPageHeader title="Produk" description="Produk yang tampil di Toko Cleanova. Produk nonaktif tidak bisa dibeli." />

      <div className="space-y-8">
        {isPending && (
          <div className="fixed inset-0 bg-white/40 backdrop-blur-sm z-50 flex items-start justify-center pt-32">
            <div className="w-10 h-10 rounded-full border-4 border-stone-200 border-t-stone-900 animate-spin" />
          </div>
        )}

        {/* Form */}
        <section className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <div className={`px-6 py-5 border-b border-stone-200 ${editing ? "bg-amber-50/50" : "bg-stone-50/50"}`}>
            <h2 className="text-base font-semibold flex items-center justify-between">
              <span>{editing ? "Edit Produk" : "Tambah Produk Baru"}</span>
              {editing && (
                <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-xl">Mode Edit</span>
              )}
            </h2>
          </div>

          <form ref={formRef} onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Image */}
            <div className="md:col-span-5">
              <ImageUploadField
                label="Gambar Produk"
                value={imageUrl}
                onChange={setImageUrl}
                folder="products"
                aspect="aspect-square"
                hint="Disarankan kotak (1:1), maks. 5MB."
              />
            </div>

            {/* Fields */}
            <div className="md:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="p-name" className="block text-sm font-medium text-stone-700">Nama Produk</label>
                <input
                  id="p-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-colors"
                  placeholder="Cleanova Polish Cream 50ml"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="p-price" className="block text-sm font-medium text-stone-700">Harga (Rp)</label>
                  <input
                    id="p-price"
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-colors"
                    placeholder="125000"
                  />
                  {price && (
                    <p className="text-[11px] text-stone-500">{formatRupiah(parseInt(price, 10) || 0)}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="p-stock" className="block text-sm font-medium text-stone-700">Stok</label>
                  <input
                    id="p-stock"
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-colors"
                    placeholder="20"
                  />
                </div>

                <div className="space-y-1.5 col-span-2 sm:col-span-1">
                  <label htmlFor="p-weight" className="block text-sm font-medium text-stone-700">Berat (gram)</label>
                  <input
                    id="p-weight"
                    type="number"
                    min={1}
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-colors"
                    placeholder="500"
                  />
                  {weight && (
                    <p className="text-[11px] text-stone-500">
                      {(parseInt(weight, 10) || 0) >= 1000
                        ? `${((parseInt(weight, 10) || 0) / 1000).toLocaleString("id-ID")} kg`
                        : `${parseInt(weight, 10) || 0} gram`}
                    </p>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-stone-500 -mt-2">Berat dipakai untuk menghitung ongkir otomatis (Biteship). Default 500 gram jika kosong.</p>

              <div className="space-y-1.5">
                <label htmlFor="p-desc" className="block text-sm font-medium text-stone-700">Deskripsi</label>
                <textarea
                  id="p-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-colors resize-y"
                  placeholder="Deskripsi singkat produk, manfaat, cara pakai…"
                />
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm text-stone-700">Aktif (tampilkan di toko)</span>
              </label>

              {errorMsg && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded text-sm">
                  ⚠ {errorMsg}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                {editing && (
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={isPending}
                    className="px-6 py-2.5 bg-white border border-stone-300 hover:bg-stone-50 text-stone-700 font-medium rounded-xl text-sm disabled:opacity-50"
                  >
                    Batal
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isPending || !imageUrl}
                  className={`px-6 py-2.5 text-white font-medium rounded-xl text-sm disabled:opacity-50 min-w-[160px] ${editing ? "bg-amber-600 hover:bg-amber-700" : "bg-ink hover:bg-plum"}`}
                >
                  {isPending ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Tambah Produk"}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* List */}
        <section className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-stone-200 bg-stone-50/50 flex justify-between items-center">
            <h2 className="text-base font-semibold">Daftar Produk</h2>
            <span className="text-xs font-medium text-stone-500 bg-stone-200 px-2 py-1 rounded">Total: {products.length}</span>
          </div>

          {products.length === 0 ? (
            <div className="p-12 text-center text-sm text-stone-500">
              Belum ada produk. Tambahkan produk pertama menggunakan form di atas.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 text-xs uppercase tracking-wider font-semibold">
                    <th className="px-6 py-4">Produk</th>
                    <th className="px-6 py-4 w-32">Harga</th>
                    <th className="px-6 py-4 w-20 text-center">Stok</th>
                    <th className="px-6 py-4 w-24 text-center">Berat</th>
                    <th className="px-6 py-4 w-24 text-center">Status</th>
                    <th className="px-6 py-4 w-40 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-stone-200">
                  {products.map((p) => (
                    <tr key={p.id} className={`transition-colors ${editing?.id === p.id ? "bg-amber-50/30" : "hover:bg-stone-50"}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 flex-shrink-0 rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
                            {p.imageUrl ? (
                              <Image src={p.imageUrl} alt={p.name} fill sizes="48px" className="object-cover" unoptimized />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-stone-900 line-clamp-1">{p.name}</div>
                            <div className="text-xs text-stone-500 line-clamp-1 mt-0.5 font-mono">{p.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-stone-900">
                        {formatRupiah(p.price)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`text-sm font-semibold ${p.stock === 0 ? "text-rose-600" : "text-stone-900"}`}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-stone-600">
                        {p.weight >= 1000 ? `${(p.weight / 1000).toLocaleString("id-ID")} kg` : `${p.weight} g`}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        {p.isActive ? (
                          <span className="inline-flex items-center px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">Aktif</span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-stone-100 text-stone-600">Nonaktif</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEdit(p)}
                            className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium bg-white text-stone-700 hover:bg-stone-50 rounded transition-colors border border-stone-300"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(p)}
                            disabled={isPending}
                            className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 rounded transition-colors border border-red-200 disabled:opacity-50"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
