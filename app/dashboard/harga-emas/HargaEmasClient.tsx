"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GOLD_GRADES, SILVER_GRADES, estimateJewelry, type Grade, type MetalQuote } from "../../../lib/metal-prices";

const REFRESH_MS = 30_000;

type Metal = "emas" | "perak";

const rupiah = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);
const percent = (p: number) => `${(p * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
const grams = (g: number) => g.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function ago(iso: string, now: number): string {
  const sec = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (sec < 10) return "baru saja";
  if (sec < 60) return `${sec} detik lalu`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} menit lalu`;
  return new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + " WIB";
}

/** Warna emas makin pucat seiring kadar turun (24K kuning pekat → 9K pucat). */
function goldTone(purity: number) {
  const t = Math.min(1, Math.max(0, (purity - 0.35) / 0.65));
  const mix = (a: number, b: number) => Math.round(b + (a - b) * t);
  const deep = `rgb(${mix(214, 226)},${mix(160, 206)},${mix(52, 150)})`;
  const light = `rgb(${mix(255, 250)},${mix(236, 242)},${mix(170, 222)})`;
  return `linear-gradient(135deg, ${light} 0%, ${deep} 55%, ${light} 100%)`;
}
const SILVER_TONE = "linear-gradient(135deg,#ffffff 0%,#c4c8d2 55%,#f1f2f6 100%)";

/* ----------------------------- Papan angka ----------------------------- */

/** Angka bergaya papan jadwal bandara: tiap digit berganti dengan animasi balik. */
function FlapPrice({ value, size = "lg" }: { value: string; size?: "lg" | "md" }) {
  const tile = size === "lg" ? "h-12 w-8 text-[28px] sm:h-14 sm:w-9 sm:text-[32px]" : "h-9 w-6 text-xl";
  return (
    <span className="inline-flex items-end gap-[3px] font-mono font-semibold tabular-nums" aria-label={value}>
      {value.split("").map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={`${i}-${ch}`} aria-hidden="true" className={`relative grid place-items-center overflow-hidden rounded-[6px] bg-[#140a24] text-[#f6dc8e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_0_rgba(0,0,0,0.4)] animate-flip ${tile}`}>
            {ch}
            <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/60" />
          </span>
        ) : (
          <span key={`${i}-${ch}`} aria-hidden="true" className={`pb-1 text-white/70 ${size === "lg" ? "text-xl sm:text-2xl" : "text-base"} ${ch === " " ? "w-1.5" : ""}`}>
            {ch}
          </span>
        )
      )}
    </span>
  );
}

/* ----------------------------- Batangan ----------------------------- */

function Ingot({ metal }: { metal: Metal }) {
  const gold = metal === "emas";
  return (
    <div className="relative mx-auto w-full max-w-[260px]" aria-hidden="true">
      {/* bayangan di lantai brankas */}
      <div className="absolute -bottom-3 left-[8%] right-[8%] h-5 rounded-[50%] bg-black/50 blur-md" />
      <div
        className="relative h-[92px] overflow-hidden sm:h-[104px]"
        style={{
          clipPath: "polygon(9% 0, 91% 0, 100% 100%, 0 100%)",
          background: gold
            ? "linear-gradient(180deg,#fff2bf 0%,#f1cf6e 30%,#c9962e 72%,#9c6d18 100%)"
            : "linear-gradient(180deg,#ffffff 0%,#dfe2e9 30%,#a9afbb 72%,#7d8390 100%)",
        }}
      >
        {/* permukaan atas */}
        <div
          className="absolute inset-x-[9%] top-0 h-[38%]"
          style={{ background: gold ? "linear-gradient(180deg,#fff8dc,#f3d784)" : "linear-gradient(180deg,#ffffff,#e9ebf0)" }}
        />
        {/* cap */}
        <div className={`absolute inset-x-0 bottom-[13%] text-center font-mono leading-tight ${gold ? "text-[#6e4a0c]" : "text-[#4a4f5a]"}`} style={{ textShadow: gold ? "0 1px 0 rgba(255,240,190,0.8)" : "0 1px 0 rgba(255,255,255,0.8)" }}>
          <p className="text-[9px] font-bold uppercase tracking-[0.32em] sm:text-[10px]">{gold ? "Fine Gold" : "Fine Silver"}</p>
          <p className="text-[15px] font-bold tracking-[0.12em] sm:text-base">{gold ? "999.9" : "999"}</p>
          <p className="text-[9px] font-semibold tracking-[0.3em] sm:text-[10px]">1 GRAM</p>
        </div>
        {/* kilau lewat */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-shine" />
      </div>
    </div>
  );
}

/** Selisih harga sejak halaman dibuka. */
function Change({ diff }: { diff: number }) {
  if (Math.abs(diff) < 1)
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/70">
        <span className="h-1.5 w-1.5 rounded-full bg-white/50" /> Stabil sejak kamu buka
      </span>
    );
  const up = diff > 0;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${up ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>
      <svg className={`h-2.5 w-2.5 ${up ? "" : "rotate-180"}`} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M6 2 11 9H1z" /></svg>
      {up ? "Naik" : "Turun"} {rupiah(Math.abs(diff))} sejak kamu buka
    </span>
  );
}

/* ----------------------------- Halaman ----------------------------- */

export default function HargaEmasClient({ initial }: { initial: MetalQuote | null }) {
  const [quote, setQuote] = useState<MetalQuote | null>(initial);
  const [error, setError] = useState<string | null>(initial ? null : "Harga belum bisa dimuat.");
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [baseline, setBaseline] = useState<MetalQuote | null>(initial);

  // Pilihan kalkulator (juga dipilih lewat label harga di etalase).
  const [metal, setMetal] = useState<Metal>("emas");
  const [gradeKey, setGradeKey] = useState("17k");
  const [weight, setWeight] = useState("3");
  const [making, setMaking] = useState(15);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/harga-logam", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Gagal memuat harga.");
      const next = data as MetalQuote;
      setBaseline((b) => b ?? next);
      setQuote(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat harga.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Jam untuk teks "diperbarui … lalu" (hanya di browser, supaya tidak beda dengan render server).
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Perbarui otomatis selama tab terlihat.
  useEffect(() => {
    // Server gagal memuat harga awal: coba lagi segera dari browser.
    const first = initial ? null : setTimeout(() => void refresh(), 0);
    const id = setInterval(() => {
      if (!document.hidden) void refresh();
    }, REFRESH_MS);
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      if (first) clearTimeout(first);
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [initial, refresh]);

  const pick = (m: Metal, key: string) => {
    if (m !== metal) setMaking(m === "emas" ? 15 : 100);
    setMetal(m);
    setGradeKey(key);
  };

  const grades = metal === "emas" ? GOLD_GRADES : SILVER_GRADES;
  const grade = grades.find((g) => g.key === gradeKey) ?? grades[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 sm:space-y-10">
      {/* Brankas: batangan + papan harga */}
      <section
        aria-labelledby="harga-title"
        className="relative overflow-hidden rounded-[2rem] px-5 pb-8 pt-6 text-white sm:px-10 sm:pb-10 sm:pt-8"
        style={{ background: "radial-gradient(90% 70% at 50% 110%, rgba(214,160,52,0.35) 0%, transparent 60%), radial-gradient(120% 90% at 15% 0%, #4b2c7d 0%, #2a1748 50%, #150a28 100%)" }}
      >
        {/* garis pintu brankas */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.6rem] border border-dashed border-[#d9b878]/25" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border-[18px] border-white/[0.04]" />

        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <p className="eyebrow text-[#e9cf8f]">Harga Emas Live</p>
            <h1 id="harga-title" className="display mt-3 text-4xl sm:text-5xl">
              Harga emas <span className="font-serif italic font-normal tracking-tight text-lavender">hari ini.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">Harga bahan per gram dari pasar emas dunia, dikonversi ke Rupiah dan diperbarui sendiri setiap 30 detik.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                {!error && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${error ? "bg-white/40" : "bg-emerald-400"}`} />
              </span>
              {error ? "Offline" : "Live"}
              {quote && now !== null && <span className="font-medium text-white/60">· {ago(quote.updatedAt, now)}</span>}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              aria-label="Perbarui harga sekarang"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-50"
            >
              <svg className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
            </button>
          </div>
        </div>

        {error && (
          <p role="status" className="relative mt-5 rounded-2xl bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
            {error} {quote ? "Angka di bawah adalah harga terakhir yang berhasil dimuat." : ""}
          </p>
        )}

        {quote ? (
          <div className="relative mt-8 grid gap-10 md:grid-cols-2 md:gap-6">
            {(
              [
                { m: "emas" as const, title: "Emas 24K", perGram: quote.goldIdrGram * 0.999, base: baseline ? baseline.goldIdrGram * 0.999 : null, spot: `Spot dunia ${usd(quote.goldUsdOz)}/troy ons · kurs ${rupiah(quote.usdIdr)}` },
                { m: "perak" as const, title: "Perak 999", perGram: quote.silverIdrGram * 0.999, base: baseline ? baseline.silverIdrGram * 0.999 : null, spot: `Spot dunia ${usd(quote.silverUsdOz)}/troy ons` },
              ]
            ).map((b) => (
              <div key={b.m} className="flex flex-col items-center text-center">
                <Ingot metal={b.m} />
                <p className="mt-7 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">{b.title} · per gram</p>
                <div className="mt-2">
                  <FlapPrice value={rupiah(b.perGram)} />
                </div>
                <div className="mt-3">{b.base !== null && <Change diff={b.perGram - b.base} />}</div>
                <p className="mt-3 text-[11px] text-white/50">{b.spot}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="relative mt-10 text-center text-sm text-white/70">Harga sedang dimuat… Kalau lama, tekan tombol perbarui.</p>
        )}
      </section>

      {quote && (
        <>
          {/* Etalase kadar: label harga gantung */}
          <section aria-labelledby="etalase-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="etalase-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
                  Etalase <span className="font-serif italic font-normal text-plum">per kadar</span>
                </h2>
                <p className="mt-1 text-sm text-stone-500">Nilai bahan per gram. Ketuk label untuk menghitung perhiasanmu.</p>
              </div>
            </div>
            <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-3 pt-3 [scrollbar-width:none] md:-mx-10 md:px-10 [&::-webkit-scrollbar]:hidden">
              <ul className="flex w-max gap-3">
                {[...GOLD_GRADES.map((g) => ({ m: "emas" as Metal, g })), ...SILVER_GRADES.map((g) => ({ m: "perak" as Metal, g }))].map(({ m, g }) => (
                  <li key={`${m}-${g.key}`}>
                    <PriceTag metal={m} grade={g} price={(m === "emas" ? quote.goldIdrGram : quote.silverIdrGram) * g.purity} active={metal === m && grade.key === g.key} onClick={() => pick(m, g.key)} />
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Timbangan + nota */}
          <Calculator quote={quote} metal={metal} grade={grade} weight={weight} setWeight={setWeight} making={making} setMaking={setMaking} onPick={pick} now={now} />
        </>
      )}

      {/* Penjelasan */}
      <section aria-labelledby="beda-title" className="grid gap-3 md:grid-cols-3 md:gap-4">
        <h2 id="beda-title" className="sr-only">Kenapa beda dengan harga di toko</h2>
        {[
          { n: "01", t: "Ini harga bahan", d: "Dihitung dari harga emas dan perak di pasar dunia, per gram sesuai kadar." },
          { n: "02", t: "Toko menambah ongkos", d: "Harga perhiasan sudah termasuk ongkos bikin, desain, dan margin. Emas batangan bermerek ada biaya cetak & sertifikat." },
          { n: "03", t: "Jual kembali lebih rendah", d: "Saat buyback, toko biasanya memotong sekian persen dari nilai bahan. Tanyakan potongannya dulu." },
        ].map((x) => (
          <article key={x.n} className="rounded-3xl border border-stone-200/80 bg-white p-5">
            <span className="font-mono text-xs font-semibold text-amber-600">{x.n}</span>
            <h3 className="mt-2 font-semibold">{x.t}</h3>
            <p className="mt-1 text-sm leading-relaxed text-stone-500">{x.d}</p>
          </article>
        ))}
      </section>

      <Link href="/dashboard/cek-kilau" className="group relative flex flex-col gap-4 overflow-hidden rounded-[1.75rem] bg-plum-deep p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#d6a034]/30 blur-3xl" />
        <div className="relative">
          <p className="eyebrow text-[#e9cf8f]">Nilai ada di kilaunya</p>
          <p className="mt-2 font-serif text-2xl italic leading-snug sm:text-3xl">Emasmu mahal, jangan dibiarkan kusam.</p>
        </div>
        <span className="relative inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-plum-deep transition-colors group-hover:bg-lavender">
          Cek kondisinya <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
        </span>
      </Link>

      <p className="text-xs leading-relaxed text-stone-500">
        Sumber: harga spot dari gold-api.com, kurs USD→IDR dari {quote?.fxSource ?? "ExchangeRate-API"}
        {quote ? ` (diperbarui ${new Date(quote.fxUpdatedAt).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long" })})` : ""}. Angka hanya
        sebagai acuan, bukan penawaran jual-beli maupun saran investasi.
      </p>
    </div>
  );
}

/* ----------------------------- Label harga ----------------------------- */

function PriceTag({ metal, grade, price, active, onClick }: { metal: Metal; grade: Grade; price: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${metal === "emas" ? `Emas ${grade.label}` : grade.label}, ${rupiah(price)} per gram`}
      className={`group relative flex w-[148px] flex-col items-center pt-5 transition-transform duration-300 ${active ? "-translate-y-1" : "hover:-translate-y-0.5"}`}
      style={{ transformOrigin: "50% 0" }}
    >
      {/* tali gantung */}
      <span aria-hidden="true" className="absolute left-1/2 top-0 h-6 w-px -translate-x-1/2 bg-stone-400" />
      <span
        className={`relative w-full rounded-2xl px-3 pb-4 pt-5 text-center shadow-[0_14px_24px_-14px_rgba(42,23,72,0.55)] ring-1 transition-shadow ${active ? "ring-2 ring-plum" : "ring-black/5"}`}
        style={{ background: metal === "emas" ? goldTone(grade.purity) : SILVER_TONE }}
      >
        <span aria-hidden="true" className="absolute left-1/2 top-2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-mist shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] ring-1 ring-black/10" />
        <span className={`block font-mono text-2xl font-bold ${metal === "emas" ? "text-[#5c3f08]" : "text-stone-700"}`}>{metal === "emas" ? grade.label : grade.key}</span>
        <span className={`block text-[11px] font-semibold ${metal === "emas" ? "text-[#7a5a12]" : "text-stone-500"}`}>{metal === "emas" ? `Emas · ${percent(grade.purity)}` : `Perak · ${percent(grade.purity)}`}</span>
        <span className="mt-2 block rounded-lg bg-white/70 px-2 py-1.5 font-mono text-[13px] font-bold tabular-nums text-ink">{rupiah(price)}</span>
        <span className="mt-1.5 block text-[10px] leading-snug text-black/50">{grade.note}</span>
      </span>
    </button>
  );
}

/* ----------------------------- Timbangan & nota ----------------------------- */

function Calculator({
  quote,
  metal,
  grade,
  weight,
  setWeight,
  making,
  setMaking,
  onPick,
  now,
}: {
  quote: MetalQuote;
  metal: Metal;
  grade: Grade;
  weight: string;
  setWeight: (v: string) => void;
  making: number;
  setMaking: (v: number) => void;
  onPick: (m: Metal, key: string) => void;
  now: number | null;
}) {
  const g = Number(weight.replace(",", "."));
  const valid = Number.isFinite(g) && g > 0;
  const perGram = (metal === "emas" ? quote.goldIdrGram : quote.silverIdrGram) * grade.purity;
  const est = estimateJewelry({ grams: g, purity: grade.purity, pureIdrPerGram: metal === "emas" ? quote.goldIdrGram : quote.silverIdrGram, makingPct: making });
  const step = (d: number) => setWeight(String(Math.max(0, Math.round(((valid ? g : 0) + d) * 100) / 100)).replace(".", ","));
  const grades = metal === "emas" ? GOLD_GRADES : SILVER_GRADES;
  const label = metal === "emas" ? `Emas ${grade.label} (${percent(grade.purity)})` : grade.label;
  const dotted = "flex items-baseline gap-2 before:order-2 before:flex-1 before:border-b before:border-dotted before:border-stone-300 before:content-['']";

  return (
    <section aria-labelledby="kalkulator-title" className="grid gap-4 lg:grid-cols-12 lg:gap-5">
      {/* Timbangan */}
      <div className="rounded-[1.75rem] border border-stone-200/80 bg-white p-5 sm:p-6 lg:col-span-7">
        <h2 id="kalkulator-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
          Timbang <span className="font-serif italic font-normal text-plum">perhiasanmu</span>
        </h2>
        <p className="mt-1 text-sm text-stone-500">Masukkan beratnya, lihat perkiraan harganya di nota.</p>

        <div className="mt-5 rounded-[1.5rem] bg-gradient-to-b from-stone-200 to-stone-300 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
          {/* piringan timbangan */}
          <div className="mx-auto -mt-1 mb-3 h-3 w-2/3 rounded-full bg-gradient-to-b from-white to-stone-300 shadow-[0_6px_10px_-6px_rgba(0,0,0,0.4)]" aria-hidden="true" />
          <div className="flex items-center gap-2 rounded-2xl bg-stone-800 p-2">
            <button type="button" onClick={() => step(-0.5)} aria-label="Kurangi 0,5 gram" className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl bg-stone-700 text-xl font-semibold text-white hover:bg-stone-600">
              −
            </button>
            <label className="relative flex-1">
              <span className="sr-only">Berat dalam gram</span>
              <input
                type="text"
                inputMode="decimal"
                value={weight}
                onChange={(e) => setWeight(e.target.value.replace(/[^\d.,]/g, ""))}
                className="w-full rounded-xl bg-[#c9d6b4] px-4 py-2.5 pr-12 text-right font-mono text-3xl font-semibold tabular-nums text-[#1f2a16] shadow-[inset_0_2px_6px_rgba(0,0,0,0.35)] focus:outline-none focus:ring-4 focus:ring-[#c9d6b4]/40"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-lg font-semibold text-[#1f2a16]/70">g</span>
            </label>
            <button type="button" onClick={() => step(0.5)} aria-label="Tambah 0,5 gram" className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl bg-stone-700 text-xl font-semibold text-white hover:bg-stone-600">
              +
            </button>
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {[1, 2, 3, 5, 10].map((n) => (
              <button key={n} type="button" onClick={() => setWeight(String(n))} className="rounded-full bg-white/80 px-3 py-1 font-mono text-xs font-semibold text-stone-700 hover:bg-white">
                {n} g
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs font-medium text-stone-600">Logam & kadar</p>
            <div className="flex gap-2">
              <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1" role="group" aria-label="Jenis logam">
                {(["emas", "perak"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={metal === m}
                    onClick={() => onPick(m, m === "emas" ? "17k" : "925")}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold capitalize transition-colors ${metal === m ? "bg-white text-plum shadow-sm" : "text-stone-500"}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <select value={grade.key} onChange={(e) => onPick(metal, e.target.value)} aria-label="Kadar" className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 text-sm focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60">
                {grades.map((x) => (
                  <option key={x.key} value={x.key}>
                    {metal === "emas" ? `${x.label} · ${percent(x.purity)}` : x.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="block">
            <span className="mb-1.5 flex justify-between text-xs font-medium text-stone-600">
              Ongkos bikin toko <span className="font-semibold text-ink">{making}%</span>
            </span>
            <input type="range" min={0} max={metal === "emas" ? 40 : 300} step={metal === "emas" ? 1 : 5} value={making} onChange={(e) => setMaking(Number(e.target.value))} className="mt-2 w-full accent-plum" />
          </label>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-stone-500">Ongkos bikin tiap toko berbeda. Perhiasan perak biasanya punya ongkos bikin lebih besar daripada nilai bahannya.</p>
      </div>

      {/* Nota */}
      <div className="lg:col-span-5">
        <div
          className="relative bg-[#fffdf7] px-6 pb-10 pt-6 font-mono text-[13px] text-stone-700 shadow-[0_24px_40px_-24px_rgba(42,23,72,0.45)]"
          style={{
            WebkitMaskImage: "radial-gradient(circle at 10px 100%, transparent 7px, #000 7.5px)",
            WebkitMaskSize: "20px 100%",
            WebkitMaskPosition: "-10px 0",
            maskImage: "radial-gradient(circle at 10px 100%, transparent 7px, #000 7.5px)",
            maskSize: "20px 100%",
            maskPosition: "-10px 0",
          }}
        >
          <div className="text-center">
            <p className="text-sm font-bold tracking-[0.3em] text-ink">NOTA ESTIMASI</p>
            <p className="mt-1 text-[11px] text-stone-500">Cleanova Circle · Harga Emas Live</p>
            <p className="text-[11px] text-stone-500">
              {now !== null ? new Date(now).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WIB" : " "}
            </p>
          </div>
          <div className="my-4 border-t-2 border-dashed border-stone-300" />
          <p className="font-semibold text-ink">{label}</p>
          <p className="mt-1 text-stone-500">
            {valid ? grams(g) : "0,00"} g × {rupiah(perGram)}
          </p>
          <div className="mt-4 space-y-2">
            <p className={dotted}>
              <span>Nilai bahan</span>
              <span className="order-3 tabular-nums text-ink">{rupiah(est.material)}</span>
            </p>
            <p className={dotted}>
              <span>Ongkos bikin {making}%</span>
              <span className="order-3 tabular-nums text-ink">{rupiah(est.making)}</span>
            </p>
          </div>
          <div className="my-4 border-t-2 border-double border-stone-400" />
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-bold text-ink">PERKIRAAN</span>
            <span className="text-xl font-bold tabular-nums text-plum">{rupiah(est.total)}</span>
          </p>
          <p className="mt-5 text-center text-[11px] leading-relaxed text-stone-400">Bukan harga resmi toko. Harga bahan mengikuti pasar dunia saat ini.</p>
          <span aria-hidden="true" className="pointer-events-none absolute right-5 top-16 rotate-[-14deg] rounded-md border-2 border-plum/30 px-2 py-0.5 text-[11px] font-bold tracking-[0.2em] text-plum/40">
            ESTIMASI
          </span>
        </div>
      </div>
    </section>
  );
}
