"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import VideoCard, { type CardVideo } from "../components/VideoCard";
import { SWATCH, Swatch, typePhoto } from "../components/Swatch";
import { addJewelryAction } from "../lemari/actions";
import {
  CARE_MAP,
  CARE_PROFILES,
  CONDITIONS,
  FREQUENCIES,
  diagnose,
  matchProducts,
  matchVideos,
  type Condition,
  type Frequency,
  type JewelryType,
} from "../../../lib/care";
import { discountPercent, formatRupiah } from "../../../lib/shop";
import { SHELVES, SHELF_ICON, SHELF_MAP, autoName, nameForShelf, shelfOf, type ShelfKey } from "../../../lib/lemari";

export type QuizVideo = CardVideo & { description: string };
export type QuizProduct = { id: string; name: string; slug: string; imageUrl: string; price: number; compareAtPrice: number | null; highlights: string[] };

function ScoreRing({ score }: { score: number }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-40 w-40 flex-shrink-0">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="64" cy="64" r={r} fill="none" strokeWidth="10" className="stroke-white/15" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(c * score) / 100} ${c}`}
          className="stroke-lavender transition-[stroke-dasharray] duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-5xl font-semibold tracking-tight">{score}</span>
        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/60">Skor Kilau</span>
      </div>
    </div>
  );
}

const STEP_TITLES = ["Pilih jenisnya", "Kondisinya sekarang", "Seberapa sering dipakai"];

export default function CekKilauClient({ videos, products }: { videos: QuizVideo[]; products: QuizProduct[] }) {
  const [step, setStep] = useState(0);
  const [type, setType] = useState<JewelryType | null>(null);
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [frequency, setFrequency] = useState<Frequency | null>(null);

  const done = step === 3 && type && frequency;
  const result = done ? diagnose(type, conditions, frequency) : null;

  const toggleCondition = (c: Condition) => {
    setConditions((prev) => {
      if (c === "rutin") return prev.includes("rutin") ? [] : ["rutin"];
      const without = prev.filter((x) => x !== "rutin");
      return without.includes(c) ? without.filter((x) => x !== c) : [...without, c];
    });
  };

  const restart = () => {
    setStep(0);
    setType(null);
    setConditions([]);
    setFrequency(null);
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (result && type && frequency) {
    return <Result type={type} conditions={conditions} frequency={frequency} result={result} videos={videos} products={products} onRestart={restart} />;
  }

  return (
    <div className="mx-auto max-w-4xl">
      <header className="text-center">
        <p className="eyebrow text-amber-700">Cek Kilau</p>
        <h1 className="display mt-3 text-4xl sm:text-5xl text-ink">
          Seberapa kinclong <span className="font-serif italic font-normal tracking-tight text-plum">koleksimu?</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-stone-500">Perhiasan, jam tangan, atau gelang kesayangan. Pilih jenis dan kondisinya, lalu dapatkan cara rawat dan jadwal yang pas.</p>
      </header>

      {/* Progres */}
      <div className="mx-auto mt-10 max-w-md">
        <div className="flex items-center justify-between text-xs font-medium text-stone-500">
          <span>
            Langkah {step + 1} dari 3 · <span className="text-ink">{STEP_TITLES[step]}</span>
          </span>
          {step > 0 && (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="font-semibold text-plum hover:underline">
              ← Kembali
            </button>
          )}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`h-1.5 rounded-full transition-colors duration-500 ${i <= step ? "bg-plum" : "bg-stone-200"}`} />
          ))}
        </div>
      </div>

      <div key={step} className="mt-8 animate-rise [animation-duration:450ms]">
        {step === 0 && (
          <fieldset>
            <legend className="mb-5 w-full text-center text-xl font-semibold tracking-tight">Apa yang mau kamu rawat?</legend>
            <div className="mx-auto grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3">
              {CARE_PROFILES.map((p) => {
                const active = type === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setType(p.key);
                      setStep(1);
                    }}
                    className={`group relative aspect-[4/3] overflow-hidden rounded-2xl text-left transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-plum/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${
                      active ? "ring-2 ring-plum ring-offset-2 ring-offset-mist" : ""
                    }`}
                    style={{ background: SWATCH[p.key] }}
                  >
                    <Image src={typePhoto(p.key)} alt="" fill sizes="(max-width: 640px) 50vw, 260px" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-4">
                      <span className="block text-sm font-semibold leading-snug sm:text-base">{p.label}</span>
                      <span className="mt-0.5 hidden text-xs leading-snug text-white/75 sm:block">{p.examples}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {step === 1 && type && (
          <fieldset>
            <legend className="mb-1 w-full text-center text-xl font-semibold tracking-tight">Bagaimana kondisi {CARE_MAP[type].short.toLowerCase()}-mu?</legend>
            <p className="mb-5 text-center text-sm text-stone-500">Boleh pilih lebih dari satu.</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {CONDITIONS.map((c) => {
                const active = conditions.includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    role="checkbox"
                    aria-checked={active}
                    onClick={() => toggleCondition(c.key)}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${
                      active ? "border-plum bg-lavender-soft/70" : "border-stone-200/80 bg-white hover:border-stone-300"
                    }`}
                  >
                    <span className={`mt-0.5 grid h-5 w-5 flex-shrink-0 place-items-center rounded-md border-2 transition-colors ${active ? "border-plum bg-plum text-white" : "border-stone-300"}`}>
                      {active && (
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                      )}
                    </span>
                    <span>
                      <span className="block font-semibold">{c.label}</span>
                      <span className="mt-0.5 block text-xs text-stone-500">{c.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                disabled={conditions.length === 0}
                onClick={() => setStep(2)}
                className="rounded-full bg-ink px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-plum disabled:cursor-not-allowed disabled:opacity-30"
              >
                Lanjut
              </button>
            </div>
          </fieldset>
        )}

        {step === 2 && (
          <fieldset>
            <legend className="mb-5 w-full text-center text-xl font-semibold tracking-tight">Seberapa sering kamu memakainya?</legend>
            <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-3">
              {FREQUENCIES.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => {
                    setFrequency(f.key);
                    setStep(3);
                    document.querySelector("main")?.scrollTo({ top: 0 });
                  }}
                  className="rounded-2xl border border-stone-200/80 bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-plum hover:shadow-lg hover:shadow-plum/5"
                >
                  <span className="block text-lg font-semibold">{f.label}</span>
                  <span className="mt-1 block text-sm text-stone-500">{f.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <p className="mt-12 text-center text-xs text-stone-400">Butuh sekitar 30 detik. Jawabanmu tidak disimpan kecuali kamu memasukkannya ke Lemari.</p>
    </div>
  );
}

/* ------------------------------ Hasil ------------------------------ */

function Result({
  type,
  conditions,
  frequency,
  result,
  videos,
  products,
  onRestart,
}: {
  type: JewelryType;
  conditions: Condition[];
  frequency: Frequency;
  result: ReturnType<typeof diagnose>;
  videos: QuizVideo[];
  products: QuizProduct[];
  onRestart: () => void;
}) {
  const profile = CARE_MAP[type];
  const recVideos = matchVideos(videos, type, conditions, 3);
  const recProducts = matchProducts(products, result.needs, 3);
  // Jam & charm punya rak tetap; selain itu member memilih bentuknya supaya masuk rak yang pas.
  const fixedShape: ShelfKey | null = type === "jam" ? "jam" : type === "charm" ? "gelang" : null;
  const [shape, setShape] = useState<ShelfKey | null>(fixedShape);
  const [name, setName] = useState(fixedShape ? autoName(fixedShape, type, profile.short) : "");
  const [nameTouched, setNameTouched] = useState(false);
  const [cleanedToday, setCleanedToday] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const chooseShape = (sh: ShelfKey) => {
    setShape(sh);
    if (!nameTouched) setName(autoName(sh, type, profile.short));
  };
  const finalName = shape ? nameForShelf(name, shape, type) : name.trim();
  const destination = SHELF_MAP[shelfOf({ name: finalName, type })];

  const save = () =>
    startTransition(async () => {
      const res = await addJewelryAction({ name: finalName, type, intervalDays: result.intervalDays, lastCleaned: cleanedToday ? "today" : "never" });
      if (res.ok) {
        setName(res.data.name);
        setSaved(true);
        toast.success("Tersimpan di Lemari Perhiasan", { description: `Kami ingatkan setiap ${result.intervalDays} hari.` });
        res.data.newBadges.forEach((t) => toast(`🏅 Lencana baru: ${t}`));
      } else toast.error(res.error);
    });

  const share = async () => {
    const text = `Skor Kilau ${profile.short.toLowerCase()}-ku ${result.score}/100. Cek punyamu juga di Cleanova Circle!`;
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: "Cek Kilau Cleanova", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success("Teks hasil disalin");
      }
    } catch {
      /* dibatalkan pengguna */
    }
  };

  const chips = [profile.short, ...conditions.map((c) => CONDITIONS.find((x) => x.key === c)!.label), FREQUENCIES.find((f) => f.key === frequency)!.label];

  return (
    <div className="mx-auto max-w-6xl space-y-12 animate-rise">
      {/* Ringkasan */}
      <section className="relative overflow-hidden rounded-[2rem] bg-plum-deep p-6 text-white sm:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl" style={{ background: SWATCH[type] }} />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-center">
          <ScoreRing score={result.score} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-lavender">Hasil Cek Kilau</p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{result.headline}</h1>
            <p className="mt-3 max-w-xl leading-relaxed text-white/75">{result.summary}</p>
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Jawabanmu">
              {chips.map((c) => (
                <li key={c} className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85">{c}</li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-plum-deep hover:bg-lavender">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" /></svg>
                Bagikan hasil
              </button>
              <button type="button" onClick={onRestart} className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                Cek perhiasan lain
              </button>
            </div>
          </div>
        </div>
        <p className="relative mt-6 text-[11px] text-white/45">Skor Kilau adalah perkiraan dari jawabanmu, bukan hasil pemeriksaan langsung.</p>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Langkah */}
        <section>
          <h2 className="text-2xl font-semibold tracking-tight">Cara merawatnya</h2>
          <ol className="mt-5 space-y-3">
            {result.steps.map((s, i) => (
              <li key={s.title} className="flex gap-4 rounded-2xl border border-stone-200/80 bg-white p-5">
                <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-lavender-soft font-serif text-lg italic text-plum">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{s.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-stone-600">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-6 rounded-2xl border border-rose-200/70 bg-rose-50/60 p-5">
            <h3 className="text-sm font-semibold text-rose-700">Yang sebaiknya dihindari</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-stone-600">
              {result.avoid.map((a) => (
                <li key={a} className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1 w-1 flex-shrink-0 rounded-full bg-rose-400" />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Jadwal + simpan */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-6">
            <div className="flex items-center gap-4">
              <Swatch type={type} size={52} />
              <div>
                <p className="text-xs font-medium text-stone-500">Jadwal ideal</p>
                <p className="text-2xl font-semibold tracking-tight">
                  Setiap <span className="font-serif italic font-normal text-plum">{result.intervalDays} hari</span>
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-stone-500">Simpan ke Lemari Perhiasan, nanti kami kirim email pengingat saat waktunya dibersihkan.</p>

            {saved ? (
              <div className="mt-5 rounded-2xl bg-lavender-soft p-4 text-sm">
                <p className="font-semibold text-plum">Tersimpan ✓</p>
                <p className="mt-1 text-stone-600">“{name}” sudah masuk lemarimu.</p>
                <Link href="/dashboard/lemari" className="mt-3 inline-flex rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-plum">
                  Buka Lemari Perhiasan
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {!fixedShape && (
                  <fieldset>
                    <legend className="mb-1.5 text-sm font-medium text-stone-600">Bentuknya <span className="font-normal text-stone-400">· menentukan raknya</span></legend>
                    <div className="grid grid-cols-5 gap-1.5">
                      {SHELVES.filter((sh) => sh.key !== "jam").map((sh) => (
                        <button
                          key={sh.key}
                          type="button"
                          aria-pressed={shape === sh.key}
                          onClick={() => chooseShape(sh.key)}
                          className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[11px] font-semibold transition-colors ${
                            shape === sh.key ? "border-plum bg-lavender-soft/70 text-plum" : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
                          }`}
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d={SHELF_ICON[sh.key]} />
                          </svg>
                          {sh.key === "lainnya" ? "Lainnya" : sh.noun}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-stone-600">Nama perhiasan</span>
                  <input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setNameTouched(true);
                    }}
                    maxLength={60}
                    placeholder={type === "jam" ? "mis. Jam tangan kerja" : "mis. Cincin perak dari Ibu"}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60"
                  />
                  {shape && finalName ? (
                    <span className="mt-1.5 block text-xs text-stone-500">
                      {finalName !== name.trim() ? <>Tersimpan sebagai “<b className="font-semibold text-ink">{finalName}</b>” · </> : null}
                      Masuk ke <b className="font-semibold text-plum">{destination.title.toLowerCase()}</b>
                    </span>
                  ) : !shape ? (
                    <span className="mt-1.5 block text-xs text-stone-500">Pilih bentuknya dulu supaya masuk ke rak yang pas.</span>
                  ) : null}
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-600">
                  <input type="checkbox" checked={cleanedToday} onChange={(e) => setCleanedToday(e.target.checked)} className="h-4 w-4 rounded accent-plum" />
                  Sudah saya bersihkan hari ini
                </label>
                <button
                  type="button"
                  onClick={save}
                  disabled={pending || !shape || !finalName}
                  className="w-full rounded-full bg-ink py-3.5 text-sm font-semibold text-white transition-colors hover:bg-plum disabled:opacity-50"
                >
                  {pending ? "Menyimpan…" : "Simpan ke Lemari Perhiasan"}
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {recProducts.length > 0 && (
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-tight">
              Yang kamu <span className="font-serif italic font-normal text-plum">butuhkan</span>
            </h2>
            <Link href="/shop" className="text-sm font-semibold text-plum">Lihat toko →</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {recProducts.map((p) => {
              const off = discountPercent(p.price, p.compareAtPrice);
              return (
                <div key={p.id} className="group flex flex-col rounded-2xl border border-stone-200/80 bg-white p-3 transition-shadow hover:shadow-lg hover:shadow-plum/5">
                  <Link href={`/shop/${p.slug}`} className="flex items-center gap-4">
                    <span className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-lavender-soft">
                      <Image src={p.imageUrl} alt="" fill unoptimized={p.imageUrl.startsWith("http")} sizes="80px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm font-semibold leading-snug">{p.name}</span>
                      <span className="mt-1 flex items-baseline gap-2">
                        <span className="font-bold">{formatRupiah(p.price)}</span>
                        {off && <span className="text-xs font-semibold text-rose-600">-{off}%</span>}
                      </span>
                    </span>
                  </Link>
                  <Link
                    href={`/shop/tambah/${p.slug}`}
                    className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-plum"
                  >
                    + Keranjang
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {recVideos.length > 0 && (
        <section>
          <h2 className="mb-5 text-2xl font-semibold tracking-tight">
            Tonton <span className="font-serif italic font-normal text-plum">caranya</span>
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:max-w-3xl">
            {recVideos.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
