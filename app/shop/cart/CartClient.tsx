"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart, formatRupiah } from "../CartContext";
import { toast } from "sonner";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

type Props = {
  isAuthenticated: boolean;
  hasAutoVoucher: boolean;
  memberPerk: string | null;
  defaultName: string;
  defaultPhone: string;
  defaultEmail: string;
};

type Area = {
  id: string;
  name: string;
  postal_code: number | string;
};

type Rate = {
  courier_code: string;
  courier_name: string;
  courier_service_code: string;
  courier_service_name: string;
  description?: string;
  duration?: string;
  price: number;
};

export default function CartClient({ isAuthenticated, hasAutoVoucher, memberPerk, defaultName, defaultPhone, defaultEmail }: Props) {
  const { items, totalQty, totalAmount, totalWeight, setQty, remove, clear, isHydrated } = useCart();
  const router = useRouter();

  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [email, setEmail] = useState(defaultEmail);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  // --- Shipping (Biteship) ---
  const [areaQuery, setAreaQuery] = useState("");
  const [areaResults, setAreaResults] = useState<Area[]>([]);
  const [areaOpen, setAreaOpen] = useState(false);
  const [areaLoading, setAreaLoading] = useState(false);
  const [selectedArea, setSelectedArea] = useState<Area | null>(null);

  // Hasil ongkir disimpan bersama "kunci" permintaannya (area + berat); status loading diturunkan dari kunci itu.
  const [fetchedRates, setFetchedRates] = useState<{ key: string; rates: Rate[]; error: string | null; fallback: boolean }>({ key: "", rates: [], error: null, fallback: false });
  const [pickedRateKey, setPickedRateKey] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snapReady, setSnapReady] = useState<boolean>(false);

  const rateKey = (r: Rate) => `${r.courier_code}|${r.courier_service_code}`;
  // Berat total minimal 1 gram; fallback 500g/item kalau data berat kosong (cart lama).
  const effectiveWeight = Math.max(totalWeight, items.length * 500, 1);
  const ratesRequestKey = selectedArea ? `${selectedArea.id}|${effectiveWeight}` : "";
  const ratesReady = !!ratesRequestKey && fetchedRates.key === ratesRequestKey;
  const ratesLoading = !!ratesRequestKey && !ratesReady;
  const rates = ratesReady ? fetchedRates.rates : [];
  const ratesError = ratesReady ? fetchedRates.error : null;
  const ratesFallback = ratesReady && fetchedRates.fallback;
  // Auto-pilih bila hanya ada satu opsi (mis. ongkir flat fallback).
  const selectedRateKey = rates.some((r) => rateKey(r) === pickedRateKey) ? pickedRateKey : rates.length === 1 ? rateKey(rates[0]) : "";
  const setSelectedRateKey = setPickedRateKey;
  const selectedRate = rates.find((r) => rateKey(r) === selectedRateKey) || null;
  const shippingCost = selectedRate?.price ?? 0;
  // Voucher: valid hanya untuk subtotal saat diterapkan — kalau isi keranjang berubah, minta terapkan ulang.
  const [voucherInput, setVoucherInput] = useState("");
  const [voucher, setVoucher] = useState<{ code: string; discount: number; description: string; subtotal: number; auto?: boolean } | null>(null);
  const [autoDismissed, setAutoDismissed] = useState(false);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const voucherStale = !!voucher && voucher.subtotal !== totalAmount;
  const discount = voucher && !voucherStale ? voucher.discount : 0;
  const grandTotal = totalAmount - discount + shippingCost;

  const applyVoucher = async (code = voucherInput) => {
    if (!code.trim()) return;
    setVoucherLoading(true);
    try {
      const res = await fetch("/api/shop/voucher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, items: items.map((it) => ({ productId: it.productId, quantity: it.quantity })) }),
      });
      const data = await res.json();
      if (!data?.ok) {
        toast.error(data?.error || "Voucher tidak bisa dipakai.");
        setVoucher(null);
        return;
      }
      setVoucher({ code: data.code, discount: data.discount, description: data.description, subtotal: totalAmount });
      setVoucherInput(data.code);
      toast.success(`Voucher ${data.code} dipakai: hemat ${formatRupiah(data.discount)}.`);
    } catch {
      toast.error("Gagal mengecek voucher. Coba lagi.");
    } finally {
      setVoucherLoading(false);
    }
  };

  // Promo otomatis (mis. diskon member Circle): dipasang sendiri & dihitung ulang saat isi keranjang berubah.
  useEffect(() => {
    if (!isHydrated || !hasAutoVoucher || autoDismissed || items.length === 0) return;
    if (voucher && !(voucher.auto && voucherStale)) return;
    let cancelled = false;
    const subtotal = totalAmount;
    (async () => {
      try {
        const res = await fetch("/api/shop/voucher", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ auto: true, items: items.map((it) => ({ productId: it.productId, quantity: it.quantity })) }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (data?.ok) setVoucher({ code: data.code, discount: data.discount, description: data.description, subtotal, auto: true });
        else if (voucher?.auto) setVoucher(null);
      } catch {
        /* abaikan — voucher manual tetap bisa dipakai */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isHydrated, hasAutoVoucher, autoDismissed, items, totalAmount, voucher, voucherStale]);

  // Polling cek snap.js sudah load.
  useEffect(() => {
    const check = () => {
      if (!window.snap) return false;
      setSnapReady(true);
      return true;
    };
    const first = window.setTimeout(check, 0);
    const t = window.setInterval(() => {
      if (check()) window.clearInterval(t);
    }, 250);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, []);

  // Debounced autocomplete area.
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    // Kalau sudah memilih area dan query masih sama, jangan cari lagi.
    if (selectedArea && areaQuery === selectedArea.name) return;
    if (areaQuery.trim().length < 3) return; // hasil lama dikosongkan di onChange
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setAreaLoading(true);
      try {
        const res = await fetch(`/api/shipping/areas?input=${encodeURIComponent(areaQuery.trim())}`);
        const data = await res.json().catch(() => ({}));
        setAreaResults(Array.isArray(data?.areas) ? data.areas : []);
        setAreaOpen(true);
      } catch {
        setAreaResults([]);
      } finally {
        setAreaLoading(false);
      }
    }, 450);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaQuery]);

  // Ambil ongkir setiap kali area terpilih / berat keranjang berubah.
  useEffect(() => {
    if (!selectedArea || !ratesRequestKey) return;
    let cancelled = false;
    const key = ratesRequestKey;
    (async () => {
      try {
        const res = await fetch("/api/shipping/rates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ destinationAreaId: selectedArea.id, weight: effectiveWeight }),
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!data?.success || !Array.isArray(data.pricing) || data.pricing.length === 0) {
          setFetchedRates({ key, rates: [], error: data?.error || "Ongkir tidak tersedia untuk tujuan ini.", fallback: false });
        } else {
          const sorted = [...data.pricing].sort((a: Rate, b: Rate) => a.price - b.price);
          setFetchedRates({ key, rates: sorted, error: null, fallback: data.fallback === true });
        }
      } catch {
        if (!cancelled) setFetchedRates({ key, rates: [], error: "Gagal mengambil ongkir. Coba lagi.", fallback: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedArea, ratesRequestKey, effectiveWeight]);

  const handleSelectArea = (area: Area) => {
    setSelectedArea(area);
    setAreaQuery(area.name);
    setAreaOpen(false);
    setAreaResults([]);
  };

  const validate = (): string | null => {
    if (items.length === 0) return "Keranjang kosong.";
    if (!name.trim()) return "Nama lengkap wajib diisi.";
    if (!email.trim()) return "Email wajib diisi.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Format email tidak valid.";
    if (!phone.trim()) return "Nomor HP wajib diisi.";
    if (!/^[0-9+\s-]{8,20}$/.test(phone.trim())) return "Nomor HP tidak valid.";
    if (!selectedArea) return "Pilih kecamatan / kode pos tujuan terlebih dahulu.";
    if (!address.trim() || address.trim().length < 10) return "Alamat lengkap (jalan/detail) minimal 10 karakter.";
    if (!selectedRate) return "Pilih kurir pengiriman terlebih dahulu.";
    return null;
  };

  const handleCheckout = async () => {
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }
    if (!snapReady || !window.snap) {
      toast.error("Modul pembayaran belum siap. Coba lagi sebentar.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Gabungkan area + alamat detail untuk shippingAddress.
      const fullAddress = `${address.trim()} — ${selectedArea!.name}`;

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((it) => ({ productId: it.productId, quantity: it.quantity })),
          voucherCode: voucher && !voucherStale ? voucher.code : undefined,
          shipping: {
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim(),
            address: fullAddress,
            notes: notes.trim() || undefined,
            destinationAreaId: selectedArea!.id,
            shippingCost,
            courier: selectedRate!.courier_code,
            courierService: selectedRate!.courier_service_code,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Checkout gagal (${res.status}).`);
      }
      if (!data?.token) throw new Error("Token pembayaran tidak diterima.");

      const orderId = data.orderId as string;
      const orderPage = `/shop/pesanan/${encodeURIComponent(orderId)}?t=${encodeURIComponent(data.orderToken ?? "")}`;

      const verifyPayment = async () => {
        try {
          await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId }),
          });
        } catch {
          // abaikan — webhook tetap akan menyinkronkan saat di produksi
        }
      };

      window.snap.pay(data.token, {
        onSuccess: async () => {
          await verifyPayment();
          clear();
          router.push(orderPage);
        },
        onPending: async () => {
          await verifyPayment();
          clear();
          router.push(orderPage);
        },
        onError: (result) => {
           
          console.error("[snap] error:", result);
          toast.error("Pembayaran gagal. Silakan coba metode pembayaran lain.");
          setIsSubmitting(false);
        },
        onClose: () => {
          setIsSubmitting(false);
          toast("Pembayaran belum selesai.", {
            description: "Pesananmu tersimpan — lanjutkan bayar kapan saja dalam 23 jam.",
            action: { label: "Lihat pesanan", onClick: () => router.push(orderPage) },
            duration: 10000,
          });
        },
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Terjadi kesalahan saat checkout.");
      setIsSubmitting(false);
    }
  };

  // Loading skeleton saat hydrate.
  if (!isHydrated) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12">
        <div className="h-8 w-40 bg-stone-200 rounded animate-pulse mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-28 bg-stone-100 rounded-2xl animate-pulse" />)}
          </div>
          <div className="h-64 bg-stone-100 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-14 space-y-8">
      {/* Header */}
      <header>
        <p className="eyebrow text-amber-700 dark:text-amber-300">Cleanova Shop</p>
        <h1 className="display mt-3 text-4xl sm:text-5xl">
          Keranjang <span className="font-serif italic font-normal tracking-tight text-plum dark:text-lavender">belanja.</span>
        </h1>
        <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">Cek kembali pesanan dan alamat pengiriman sebelum membayar.</p>
      </header>

      {items.length === 0 ? (
        <div className="border border-dashed border-stone-300 dark:border-stone-700 rounded-3xl py-20 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-stone-100 dark:bg-stone-800 mx-auto grid place-items-center text-stone-400">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272" />
            </svg>
          </div>
          <p className="text-stone-500">Keranjang Anda masih kosong.</p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 mt-2 px-6 py-3 bg-ink text-white text-sm font-semibold rounded-full hover:bg-plum transition-colors dark:bg-white dark:text-ink"
          >
            Mulai Belanja
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* LEFT — Items + Shipping */}
          <div className="lg:col-span-2 space-y-6">
            {/* Items */}
            <section className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex justify-between items-center">
                <h2 className="font-semibold text-sm">Item Pesanan ({totalQty})</h2>
                <button
                  type="button"
                  onClick={() => { if (confirm("Kosongkan keranjang?")) clear(); }}
                  className="text-xs text-rose-600 hover:text-rose-700 transition-colors"
                >
                  Kosongkan
                </button>
              </div>
              <ul className="divide-y divide-stone-200 dark:divide-stone-800">
                {items.map((it) => (
                  <li key={it.productId} className="p-5 flex gap-4 items-start">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800 flex-shrink-0">
                      {it.imageUrl ? (
                        <Image src={it.imageUrl} alt={it.name} fill sizes="80px" className="object-cover" unoptimized />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-medium text-sm text-stone-900 dark:text-white line-clamp-2">{it.name}</h3>
                          <p className="text-xs text-stone-500 mt-0.5">{formatRupiah(it.price)} / unit</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(it.productId)}
                          className="text-stone-400 hover:text-rose-600 transition-colors p-1 -mr-1"
                          aria-label="Hapus"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                          </svg>
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="inline-flex items-center border border-stone-300 dark:border-stone-700 rounded-full overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setQty(it.productId, it.quantity - 1)}
                            disabled={it.quantity <= 1}
                            className="w-8 h-8 grid place-items-center text-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30"
                            aria-label="Kurangi"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-sm font-semibold tabular-nums">{it.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQty(it.productId, it.quantity + 1)}
                            disabled={it.quantity >= it.stock}
                            className="w-8 h-8 grid place-items-center text-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30"
                            aria-label="Tambah"
                          >
                            +
                          </button>
                        </div>
                        <p className="text-sm font-semibold tabular-nums text-stone-900 dark:text-white">
                          {formatRupiah(it.price * it.quantity)}
                        </p>
                      </div>

                      {it.quantity >= it.stock && (
                        <p className="text-[11px] text-amber-600 font-medium">Maksimal stok ({it.stock}) tercapai</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Shipping form */}
            <section className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800">
                <h2 className="font-semibold text-sm">Data Pengiriman</h2>
                <p className="text-[11px] text-stone-500 mt-0.5">Wajib diisi sebelum checkout.</p>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="ship-name" className="block text-xs font-medium text-stone-700 dark:text-stone-300">Nama Lengkap</label>
                    <input
                      id="ship-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="ship-phone" className="block text-xs font-medium text-stone-700 dark:text-stone-300">No. HP</label>
                    <input
                      id="ship-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="08123456789"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ship-email" className="block text-xs font-medium text-stone-700 dark:text-stone-300">Email</label>
                  <input
                    id="ship-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="email@anda.com"
                  />
                  <p className="text-[11px] text-stone-500">Untuk pengiriman bukti pembayaran dan update resi.</p>
                </div>

                {/* Area autocomplete */}
                <div className="space-y-1.5 relative">
                  <label htmlFor="ship-area" className="block text-xs font-medium text-stone-700 dark:text-stone-300">Kecamatan / Kode Pos Tujuan</label>
                  <div className="relative">
                    <input
                      id="ship-area"
                      type="text"
                      value={areaQuery}
                      onChange={(e) => {
                        setAreaQuery(e.target.value);
                        setSelectedArea(null);
                        setPickedRateKey("");
                        if (e.target.value.trim().length < 3) setAreaResults([]);
                      }}
                      onFocus={() => { if (areaResults.length > 0) setAreaOpen(true); }}
                      autoComplete="off"
                      className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="Ketik kecamatan atau kode pos, mis. Cilandak / 12430"
                    />
                    {areaLoading && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <svg className="w-4 h-4 animate-spin text-amber-500" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                      </div>
                    )}
                    {selectedArea && !areaLoading && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {areaOpen && areaResults.length > 0 && !selectedArea && (
                    <ul className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl shadow-lg">
                      {areaResults.map((area) => (
                        <li key={area.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectArea(area)}
                            className="w-full text-left px-4 py-2.5 text-xs text-stone-700 dark:text-stone-300 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors border-b border-stone-100 dark:border-stone-800 last:border-0"
                          >
                            {area.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!selectedArea && (
                    <p className="text-[11px] text-stone-500">Pilih dari daftar yang muncul agar ongkir bisa dihitung.</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ship-address" className="block text-xs font-medium text-stone-700 dark:text-stone-300">Alamat Lengkap (Jalan, No. Rumah, RT/RW, Patokan)</label>
                  <textarea
                    id="ship-address"
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-y"
                    placeholder="Jl. Mawar No. 12, RT 8/RW 4, dekat masjid An-Nur"
                  />
                </div>

                {/* Courier rates */}
                {selectedArea && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">Pilih Kurir</label>

                    {ratesLoading && (
                      <div className="flex items-center gap-2 text-xs text-stone-500 py-3">
                        <svg className="w-4 h-4 animate-spin text-amber-500" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                        Menghitung ongkir…
                      </div>
                    )}

                    {!ratesLoading && ratesError && (
                      <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800/40 rounded-xl text-xs">
                        ⚠ {ratesError}
                      </div>
                    )}

                    {!ratesLoading && !ratesError && rates.length > 0 && (
                      <>
                        {ratesFallback && (
                          <p className="text-[11px] text-amber-600 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-lg px-3 py-2">
                            Tarif kurir real-time sedang tidak tersedia. Menampilkan ongkir standar.
                          </p>
                        )}
                        <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                        {rates.map((r) => {
                          const key = rateKey(r);
                          const active = key === selectedRateKey;
                          return (
                            <li key={key}>
                              <button
                                type="button"
                                onClick={() => setSelectedRateKey(key)}
                                className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border transition-all ${
                                  active
                                    ? "border-amber-500 bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-500"
                                    : "border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:hover:border-stone-600"
                                }`}
                              >
                                <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 grid place-items-center ${active ? "border-amber-500" : "border-stone-300"}`}>
                                  {active && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                                </span>
                                <span className="flex-1 min-w-0">
                                  <span className="block text-xs font-semibold text-stone-900 dark:text-white">
                                    {r.courier_name} · {r.courier_service_name}
                                  </span>
                                  <span className="block text-[11px] text-stone-500">
                                    {r.duration ? `Estimasi ${r.duration}` : r.description || "—"}
                                  </span>
                                </span>
                                <span className="text-sm font-bold text-stone-900 dark:text-white whitespace-nowrap">
                                  {formatRupiah(r.price)}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                        </ul>
                      </>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="ship-notes" className="block text-xs font-medium text-stone-700 dark:text-stone-300">Catatan (opsional)</label>
                  <input
                    id="ship-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="Titip ke security, dll."
                  />
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT — Summary */}
          <aside className="lg:sticky lg:top-24">
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800">
                <h2 className="font-semibold text-sm">Ringkasan Pesanan</h2>
              </div>
              <div className="p-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-stone-500">Subtotal ({totalQty} item)</span>
                  <span className="font-medium tabular-nums">{formatRupiah(totalAmount)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-500">Ongkir</span>
                  {selectedRate ? (
                    <span className="font-medium tabular-nums">{formatRupiah(shippingCost)}</span>
                  ) : (
                    <span className="text-xs text-stone-400 italic">Pilih kurir dulu</span>
                  )}
                </div>
                {selectedRate && (
                  <p className="text-[11px] text-stone-400 -mt-1">
                    {selectedRate.courier_name} · {selectedRate.courier_service_name}
                  </p>
                )}
                {/* Voucher */}
                {voucher && !voucherStale ? (
                  <div className="flex items-start justify-between gap-3 rounded-xl bg-lavender-soft/70 px-3 py-2.5 dark:bg-stone-800">
                    <div className="min-w-0">
                      {voucher.auto && <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-500">Promo otomatis</p>}
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-plum dark:text-lavender">
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 0 1 0 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 0 1 0-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375Z" />
                        </svg>
                        {voucher.code}
                      </p>
                      {voucher.description && <p className="mt-0.5 truncate text-[11px] text-stone-500">{voucher.description}</p>}
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-2">
                      <span className="font-semibold tabular-nums text-plum dark:text-lavender">−{formatRupiah(voucher.discount)}</span>
                      <button type="button" onClick={() => { if (voucher.auto) setAutoDismissed(true); setVoucher(null); setVoucherInput(""); }} aria-label="Lepas voucher" className="grid h-6 w-6 place-items-center rounded-full text-stone-400 hover:bg-white hover:text-ink dark:hover:bg-stone-700">
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  </div>
                ) : voucherStale && voucher?.auto ? (
                  <p className="rounded-xl bg-lavender-soft/50 px-3 py-2.5 text-xs text-stone-500 dark:bg-stone-800">Menghitung ulang promo…</p>
                ) : voucherStale ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-stone-300 px-3 py-2.5 text-xs dark:border-stone-700">
                    <span className="text-stone-500">Isi keranjang berubah — cek ulang voucher <b className="text-ink dark:text-white">{voucher!.code}</b>.</span>
                    <button type="button" disabled={voucherLoading} onClick={() => applyVoucher(voucher!.code)} className="font-semibold text-plum hover:underline dark:text-lavender">Terapkan</button>
                  </div>
                ) : voucherOpen ? (
                  <form
                    onSubmit={(e) => { e.preventDefault(); applyVoucher(); }}
                    className="flex gap-2"
                  >
                    <input
                      autoFocus
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                      placeholder="Kode voucher"
                      aria-label="Kode voucher"
                      className="min-w-0 flex-1 rounded-full border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-semibold uppercase tracking-wider placeholder:font-normal placeholder:normal-case placeholder:tracking-normal focus:border-plum/40 focus:outline-none focus:ring-2 focus:ring-lavender/50 dark:border-stone-700 dark:bg-stone-800"
                    />
                    <button type="submit" disabled={voucherLoading || !voucherInput.trim()} className="rounded-full bg-ink px-4 text-sm font-semibold text-white disabled:opacity-40 dark:bg-white dark:text-ink">
                      {voucherLoading ? "…" : "Pakai"}
                    </button>
                  </form>
                ) : (
                  <button type="button" onClick={() => setVoucherOpen(true)} className="flex w-full items-center justify-between rounded-xl border border-dashed border-stone-300 px-3 py-2.5 text-left text-sm text-stone-600 transition-colors hover:border-plum/50 hover:text-ink dark:border-stone-700 dark:text-stone-300">
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4 text-plum dark:text-lavender" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 0 1 0 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 0 1 0-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375Z" />
                      </svg>
                      Punya kode voucher?
                    </span>
                    <span aria-hidden="true">+</span>
                  </button>
                )}

                {!isAuthenticated && memberPerk && (
                  <div className="rounded-xl bg-plum-deep px-3.5 py-3 text-white">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-lavender">Member Cleanova Circle</p>
                    <p className="mt-1 text-sm">{memberPerk} — otomatis terpasang setelah kamu masuk.</p>
                    <p className="mt-2 flex gap-3 text-sm font-semibold">
                      <a href="/register?callbackUrl=/shop/cart" className="underline underline-offset-4 hover:text-lavender">Daftar gratis</a>
                      <a href="/login?callbackUrl=/shop/cart" className="text-white/75 hover:text-white">Masuk</a>
                    </p>
                  </div>
                )}

                <div className="border-t border-stone-200 dark:border-stone-800 pt-3 flex justify-between items-baseline">
                  <span className="font-semibold">Total</span>
                  <span className="text-lg font-bold text-amber-600 tabular-nums">{formatRupiah(grandTotal)}</span>
                </div>


                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={isSubmitting || items.length === 0 || !selectedRate}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold uppercase tracking-widest rounded-full transition-all active:scale-[0.98] transition-transform duration-150 shadow-lg shadow-amber-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Memproses…
                    </>
                  ) : (
                    <>
                      Checkout
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </>
                  )}
                </button>

                {!snapReady && (
                  <p className="text-[10px] text-stone-400 text-center">Memuat modul pembayaran…</p>
                )}

                <p className="text-[10px] text-stone-400 text-center pt-2 leading-relaxed">
                  Pembayaran diproses oleh Midtrans. Status pesanan akan otomatis ter-update setelah pembayaran selesai.
                </p>
              </div>
            </div>

            <Link
              href="/shop"
              className="block text-center mt-4 text-xs text-stone-500 hover:text-stone-900 dark:hover:text-white transition-colors"
            >
              ← Lanjutkan belanja
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
