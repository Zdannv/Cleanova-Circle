"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Swatch } from "../components/Swatch";
import { CARE_MAP } from "../../../lib/care";
import { ZODIACS, ZODIAC_MAP, daysInMonth, isZodiacKey, nextMonth, readingFor, zodiacFor, zodiacRange, zodiacsInMonth, MONTH_NAMES, type ZodiacKey } from "../../../lib/zodiac";

const STORAGE_KEY = "cleanova:zodiak";
/** Paksa simbol zodiak tampil sebagai teks, bukan emoji berwarna. */
const glyph = (s: string) => `${s}︎`;
const indexOf = (k: ZodiacKey) => ZODIACS.findIndex((z) => z.key === k);
const GOLD = "linear-gradient(135deg,#f6e7bf 0%,#d1ad66 38%,#f8ebc6 55%,#b48a45 78%,#e8d29c 100%)";

/** Bintang statis untuk langit malam (posisi tetap supaya sama di server & klien). */
const STARS = [
  [6, 12, 2], [14, 70, 1.5], [22, 34, 1], [31, 86, 2], [38, 8, 1.5], [47, 58, 1], [55, 22, 2], [63, 78, 1],
  [71, 44, 1.5], [79, 10, 1], [86, 64, 2], [93, 30, 1], [10, 48, 1], [27, 60, 1.5], [52, 90, 1], [68, 4, 1.5],
  [83, 88, 1], [96, 52, 1.5], [42, 40, 1], [3, 92, 1.5],
] as const;

export default function ZodiakClient({ year, month, today, season }: { year: number; month: number; today: number; season: ZodiacKey }) {
  const [sign, setSign] = useState<ZodiacKey>(season);
  // Putaran roda (derajat, kumulatif) supaya selalu berputar lewat jalur terpendek.
  const [rot, setRot] = useState(indexOf(season) * 30);
  const [chosen, setChosen] = useState(false);
  const [which, setWhich] = useState<"now" | "next">("now");
  const [birth, setBirth] = useState("");

  // Ambil zodiak yang pernah dipilih (disimpan di perangkat ini saja).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      /* eslint-disable react-hooks/set-state-in-effect -- sinkronisasi sekali dari localStorage */
      if (isZodiacKey(saved)) {
        setSign(saved);
        setRot(indexOf(saved) * 30);
        setChosen(true);
      }
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      /* localStorage tidak tersedia */
    }
  }, []);

  const choose = (key: ZodiacKey) => {
    const delta = ((((indexOf(key) - indexOf(sign)) % 12) + 18) % 12) - 6;
    setRot((r) => r + delta * 30);
    setSign(key);
    setChosen(true);
    try {
      localStorage.setItem(STORAGE_KEY, key);
    } catch {
      /* abaikan */
    }
  };

  const onBirth = (value: string) => {
    setBirth(value);
    const m = value.match(/^\d{4}-(\d{2})-(\d{2})$/);
    if (m) choose(zodiacFor(Number(m[1]), Number(m[2])).key);
  };

  const ym = which === "now" ? { year, month } : nextMonth(year, month);
  const r = readingFor(sign, ym.year, ym.month);
  const z = r.zodiac;
  const care = CARE_MAP[r.look.care];
  const careTip =
    r.look.care === "mutiara"
      ? "Mutiara jangan direndam. Oles dengan sikat yang dibasahi cairan Cleanova, lalu lap sampai kering."
      : `Rendam ${care.soak} dalam cairan Cleanova, sikat lembut, bilas, lalu keringkan.`;
  // Warna bulatan logam: emas putih & perak keperakan, rose gold kemerahan.
  const metalSwatch = /perak|putih|stainless/i.test(r.look.metal) ? "perak" : /rose/i.test(r.look.metal) ? "lapis" : "emas";
  const inSeason = zodiacsInMonth(ym.month);
  const nm = nextMonth(year, month);

  return (
    <div className="mx-auto max-w-6xl space-y-8 sm:space-y-10">
      {/* Langit malam + roda zodiak */}
      <section
        aria-labelledby="zodiak-title"
        className="relative overflow-hidden rounded-[2rem] px-5 pb-8 pt-7 text-white sm:px-10 sm:pb-10 sm:pt-9"
        style={{ background: "radial-gradient(80% 60% at 75% 50%, rgba(160,120,230,0.28) 0%, transparent 70%), radial-gradient(130% 100% at 10% 0%, #3d2470 0%, #1f1040 55%, #0f0722 100%)" }}
      >
        {STARS.map(([x, y, s], i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`pointer-events-none absolute rounded-full bg-white ${i % 3 === 0 ? "animate-twinkle" : "opacity-50"}`}
            style={{ left: `${x}%`, top: `${y}%`, width: s * 2, height: s * 2, animationDelay: `${(i % 5) * 0.6}s` }}
          />
        ))}

        <div className="relative grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-12 lg:gap-y-0">
          <div className="max-w-xl lg:self-end">
            <p className="eyebrow text-[#e9cf8f]">Zodiak Kilau</p>
            <h1 id="zodiak-title" className="display mt-3 text-4xl sm:text-5xl">
              Perhiasan <span className="font-serif italic font-normal tracking-tight text-lavender">sesuai zodiakmu.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">Putar rodanya, temukan zodiakmu, lalu buka Kartu Kilau: perhiasan andalan, batu, warna, dan tanggal kilaumu.</p>
          </div>

          {/* Roda */}
          <div className="relative mx-auto h-[300px] w-[300px] [--r:122px] lg:col-start-2 lg:row-span-2 lg:row-start-1 sm:h-[380px] sm:w-[380px] sm:[--r:156px]" role="radiogroup" aria-label="Pilih zodiak">
            <div aria-hidden="true" className="absolute inset-0 rounded-full border border-[#e9cf8f]/30" />
            <div aria-hidden="true" className="absolute inset-[11%] rounded-full border border-dashed border-white/15" />
            <div aria-hidden="true" className="absolute inset-[24%] rounded-full bg-[radial-gradient(circle,rgba(233,207,143,0.18)_0%,transparent_70%)]" />
            {/* Penunjuk di atas */}
            <span aria-hidden="true" className="absolute left-1/2 top-[-6px] h-3 w-3 -translate-x-1/2 rotate-45 rounded-[2px] shadow-[0_0_12px_rgba(233,207,143,0.8)]" style={{ background: GOLD }} />

            <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.3,0.7,0.2,1)]" style={{ transform: `rotate(${-rot}deg)` }}>
              {ZODIACS.map((x, i) => {
                const active = x.key === sign;
                return (
                  <button
                    key={x.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`${x.name}, ${zodiacRange(x)}`}
                    onClick={() => choose(x.key)}
                    className="absolute left-1/2 top-1/2 -ml-6 -mt-6 grid h-12 w-12 place-items-center rounded-full transition-[transform,background-color,box-shadow] duration-700 ease-[cubic-bezier(0.3,0.7,0.2,1)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#e9cf8f]/60 sm:-ml-7 sm:-mt-7 sm:h-14 sm:w-14"
                    style={{
                      transform: `rotate(${i * 30}deg) translateY(calc(var(--r) * -1)) rotate(${-i * 30 + rot}deg)`,
                      background: active ? GOLD : "rgba(255,255,255,0.07)",
                      boxShadow: active ? "0 0 24px rgba(233,207,143,0.65)" : "inset 0 0 0 1px rgba(255,255,255,0.12)",
                    }}
                  >
                    <span aria-hidden="true" className={`font-serif text-xl leading-none sm:text-2xl ${active ? "text-[#3b2a10]" : "text-white/80"}`}>
                      {glyph(x.symbol)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Tengah roda */}
            <div className="absolute inset-[26%] grid place-items-center rounded-full text-center">
              <div key={sign} className="animate-rise [animation-duration:500ms]">
                <span aria-hidden="true" className="block font-serif text-5xl leading-none text-[#f3dc9f] drop-shadow-[0_0_18px_rgba(233,207,143,0.6)] sm:text-6xl">{glyph(z.symbol)}</span>
                <p className="mt-1.5 text-lg font-semibold sm:text-xl">{z.name}</p>
                <p className="text-[11px] text-white/60 sm:text-xs">{zodiacRange(z)}</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e9cf8f]/80">Elemen {z.element}</p>
              </div>
            </div>
          </div>
          {/* Di HP roda tampil tepat di bawah judul; di layar lebar di kolom kanan. */}
          <div className="max-w-xl lg:col-start-1 lg:row-start-2 lg:mt-6 lg:self-start">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-white/70">Lupa zodiakmu? Isi tanggal lahir</span>
                <input
                  type="date"
                  value={birth}
                  onChange={(e) => onBirth(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white [color-scheme:dark] focus:border-[#e9cf8f] focus:outline-none focus:ring-4 focus:ring-[#e9cf8f]/25"
                />
              </label>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-white/70">Ramalan untuk</span>
                <div className="grid grid-cols-2 rounded-xl bg-white/10 p-1" role="group" aria-label="Pilih bulan">
                  {(
                    [
                      ["now", MONTH_NAMES[month - 1]],
                      ["next", MONTH_NAMES[nm.month - 1]],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={which === k}
                      onClick={() => setWhich(k)}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${which === k ? "bg-white text-plum-deep" : "text-white/70 hover:text-white"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs text-white/55">
              {chosen ? "Zodiakmu tersimpan di perangkat ini." : `Belum memilih? Yang tampil zodiak yang sedang berlangsung: ${ZODIAC_MAP[season].name}.`}
            </p>
          </div>

        </div>
      </section>

      {/* Kartu Kilau + ramalan */}
      <section aria-live="polite" aria-label={`Rekomendasi ${z.name} bulan ${r.monthName}`} className="grid gap-5 lg:grid-cols-12 lg:gap-6">
        {/* Kartu bergaya tarot */}
        <div className="lg:col-span-5">
          <article
            key={`${sign}-${ym.month}`}
            className="relative mx-auto max-w-sm rounded-[1.75rem] p-[5px] shadow-[0_30px_50px_-28px_rgba(42,23,72,0.7)] animate-card-in"
            style={{ background: GOLD }}
          >
            <div className="relative overflow-hidden rounded-[1.45rem] bg-[#fbf6ea] px-6 pb-7 pt-6 text-center">
              <div aria-hidden="true" className="pointer-events-none absolute inset-2.5 rounded-[1.1rem] border border-[#c9a45c]/50" />
              {(["left-4 top-4", "right-4 top-4", "left-4 bottom-4", "right-4 bottom-4"] as const).map((pos) => (
                <span key={pos} aria-hidden="true" className={`absolute ${pos} text-xs text-[#b48a45]`}>✦</span>
              ))}
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 select-none font-serif text-[200px] leading-none text-[#b48a45]/[0.07]">{glyph(z.symbol)}</span>

              <p className="relative text-[10px] font-bold uppercase tracking-[0.3em] text-[#8a6a32]">Kartu Kilau · {r.monthName} {r.year}</p>
              <div className="relative mx-auto mt-4 grid h-20 w-20 place-items-center rounded-full bg-plum-deep shadow-[0_0_0_4px_#fbf6ea,0_0_0_5px_#c9a45c]">
                <span aria-hidden="true" className="font-serif text-4xl leading-none text-[#f3dc9f]">{glyph(z.symbol)}</span>
              </div>
              <p className="relative mt-3 text-sm font-semibold text-ink">{z.name}</p>

              <div className="relative mx-auto my-4 flex items-center justify-center gap-2 text-[#c9a45c]" aria-hidden="true">
                <span className="h-px w-10 bg-current" />✦<span className="h-px w-10 bg-current" />
              </div>

              <p className="relative text-xs text-stone-500">Perhiasan andalanmu</p>
              <h2 className="relative mt-1 font-serif text-[28px] italic leading-tight text-plum-deep">{r.look.piece}</h2>

              <div className="relative mt-4 flex flex-wrap justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-[#c9a45c]/40">
                  <Swatch type={metalSwatch} size={16} />
                  {r.look.metal}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-[#c9a45c]/40">
                  <Gem color={z.stone.color} size={14} />
                  {z.stone.name}
                </span>
              </div>

              <p className="relative mx-auto mt-5 max-w-xs text-sm leading-relaxed text-stone-600">“{r.look.why}”</p>
            </div>
          </article>
          <p className="mt-3 text-center text-xs text-stone-500">Ganti zodiak atau bulan untuk membuka kartu lain.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7 lg:gap-5">
          {/* Energi bulan */}
          <article className="rounded-[1.75rem] border border-stone-200/80 bg-white p-5 sm:col-span-2 sm:p-6">
            <p className="eyebrow text-amber-700">Energi {r.monthName}</p>
            <h3 className="mt-2 text-xl font-semibold tracking-tight">{r.theme.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">{r.theme.line}</p>
            <p className="mt-3 rounded-2xl bg-lavender-soft/60 px-4 py-3 text-sm leading-relaxed text-ink">
              <b className="font-semibold">Untuk {z.name}:</b> {r.mood}
            </p>
          </article>

          {/* Kalender tanggal kilau */}
          <article className="rounded-[1.75rem] border border-stone-200/80 bg-white p-5">
            <p className="eyebrow text-amber-700">Tanggal kilau</p>
            <MiniCalendar year={r.year} month={r.month} lucky={r.luckyDays} today={which === "now" ? today : null} />
            <p className="mt-3 text-xs leading-relaxed text-stone-500">
              Pakai perhiasan andalanmu tanggal <b className="font-semibold text-ink">{r.luckyDays.join(", ")}</b> {r.monthName}.
            </p>
          </article>

          <div className="flex flex-col gap-4 lg:gap-5">
            {/* Warna */}
            <article className="rounded-[1.75rem] border border-stone-200/80 bg-white p-5">
              <p className="eyebrow text-amber-700">Warna keberuntungan</p>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-3">
                {z.colors.map((c) => (
                  <li key={c.name} className="flex items-center gap-2 text-sm font-medium">
                    <Gem color={c.hex} size={22} />
                    {c.name}
                  </li>
                ))}
              </ul>
            </article>

            {/* Teman kilau */}
            <article className="flex-1 rounded-[1.75rem] border border-stone-200/80 bg-white p-5">
              <p className="eyebrow text-amber-700">Teman kilau</p>
              <button type="button" onClick={() => choose(r.friend.key)} className="group mt-3 flex items-center gap-3 text-left">
                <span className="flex flex-shrink-0 items-center">
                  <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full bg-plum-deep font-serif text-xl text-[#f3dc9f] ring-2 ring-white">{glyph(z.symbol)}</span>
                  <span aria-hidden="true" className="-ml-2 grid h-11 w-11 place-items-center rounded-full font-serif text-xl text-[#3b2a10] ring-2 ring-white" style={{ background: GOLD }}>{glyph(r.friend.symbol)}</span>
                </span>
                <span>
                  <span className="block text-sm font-semibold group-hover:text-plum">
                    {z.name} + {r.friend.name}
                  </span>
                  <span className="block text-xs text-stone-500">Klop untuk saling pinjam perhiasan. Ketuk untuk lihat kartunya.</span>
                </span>
              </button>
            </article>
          </div>
        </div>
      </section>

      {/* Perawatan */}
      <section aria-labelledby="rawat-title" className="relative flex flex-col gap-5 overflow-hidden rounded-[1.75rem] bg-plum-deep p-6 text-white sm:p-7 lg:flex-row lg:items-center">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#d6a034]/25 blur-3xl" />
        <Swatch type={r.look.care} size={64} className="ring-2 ring-white/40" />
        <div className="relative min-w-0 flex-1">
          <h2 id="rawat-title" className="text-lg font-semibold tracking-tight">
            Biar tetap <span className="font-serif italic font-normal text-lavender">kinclong</span>
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-white/75">
            {careTip} {r.theme.care}
          </p>
        </div>
        <div className="relative flex flex-shrink-0 flex-wrap gap-2">
          <Link href="/dashboard/lemari?baru=1" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-plum-deep transition-colors hover:bg-lavender">
            Simpan ke Lemari
          </Link>
          <Link href="/dashboard/cek-kilau" className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10">
            Cek Kilau
          </Link>
        </div>
      </section>

      {/* Musim zodiak */}
      <section aria-labelledby="musim-title">
        <h2 id="musim-title" className="text-lg font-semibold tracking-tight">
          Musim zodiak di <span className="font-serif italic font-normal text-plum">{r.monthName}</span>
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {inSeason.map((x) => (
            <li key={x.key}>
              <button
                type="button"
                onClick={() => choose(x.key)}
                className="flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm transition-colors hover:border-plum/40"
              >
                <span aria-hidden="true" className="font-serif text-lg leading-none text-plum">{glyph(x.symbol)}</span>
                <span className="font-semibold">{x.name}</span>
                <span className="text-stone-500">{zodiacRange(x)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs leading-relaxed text-stone-500">
          Zodiak Kilau dibuat untuk hiburan. Batu zodiak memakai versi yang populer, dan rekomendasinya bisa kamu sesuaikan dengan selera sendiri.
        </p>
      </section>
    </div>
  );
}

/** Batu permata kecil (bentuk potongan berlian) dengan warna tertentu. */
function Gem({ color, size }: { color: string; size: number }) {
  return (
    <span aria-hidden="true" className="relative inline-block flex-shrink-0" style={{ width: size, height: size }}>
      <span
        className="absolute inset-0"
        style={{
          clipPath: "polygon(50% 0, 100% 38%, 50% 100%, 0 38%)",
          background: `linear-gradient(160deg, rgba(255,255,255,0.85) 0%, ${color} 35%, ${color} 70%, rgba(0,0,0,0.35) 100%)`,
          filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.25))",
        }}
      />
      <span className="absolute inset-x-[22%] top-[38%] h-px bg-white/60" />
    </span>
  );
}

/** Kalender bulan dengan tanggal kilau berwarna emas. */
function MiniCalendar({ year, month, lucky, today }: { year: number; month: number; lucky: number[]; today: number | null }) {
  const total = daysInMonth(year, month);
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // minggu dimulai Senin
  const cells = [...Array.from({ length: lead }, () => 0), ...Array.from({ length: total }, (_, i) => i + 1)];
  return (
    <div className="mt-3">
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-stone-400" aria-hidden="true">
        {["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
        {cells.map((d, i) => {
          if (!d) return <li key={`x${i}`} aria-hidden="true" />;
          const isLucky = lucky.includes(d);
          const isToday = today === d;
          return (
            <li
              key={d}
              aria-label={isLucky ? `${d}, tanggal kilau` : isToday ? `${d}, hari ini` : undefined}
              className={`relative grid aspect-square place-items-center rounded-lg tabular-nums ${
                isLucky ? "font-bold text-[#3b2a10] shadow-[0_4px_10px_-4px_rgba(180,138,69,0.8)]" : isToday ? "font-semibold text-plum ring-1 ring-plum" : "text-stone-500"
              }`}
              style={isLucky ? { background: GOLD } : undefined}
            >
              {d}
              {isLucky && <span aria-hidden="true" className="absolute -right-1 -top-1.5 text-[10px] text-plum">✦</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
