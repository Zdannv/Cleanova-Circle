"use client";

import { Piece, isDueState } from "../components/JewelryBox";
import { isJewelryType, statusText, type CareStatus, type JewelryType } from "../../../lib/care";
import { LEMARI_CAPACITY, SHELVES, shelfOf, type ShelfKey } from "../../../lib/lemari";
import type { ItemDTO } from "./actions";

export type Entry = { it: ItemDTO; s: CareStatus };
export type Filter = "semua" | "perlu" | "terawat";

const BRASS = "linear-gradient(135deg,#f6e7bf 0%,#d1ad66 38%,#f8ebc6 55%,#b48a45 78%,#e8d29c 100%)";
const WOOD = "linear-gradient(180deg,#5b3a83 0%,#3a2158 55%,#22113a 100%)";
const asType = (t: string): JewelryType => (isJewelryType(t) ? t : "perak");

/**
 * Lemari Perhiasan bergaya wardrobe: pintu terbuka saat dimuat, lalu rak per bentuk
 * (gantungan kalung, panel anting, bantalan cincin, tiang gelang, laci jam, rak serbaguna).
 */
export default function Wardrobe({
  ownerName,
  entries,
  filter,
  onSelect,
  onAdd,
}: {
  ownerName: string;
  entries: Entry[];
  filter: Filter;
  onSelect: (id: string) => void;
  onAdd: (shelf: ShelfKey) => void;
}) {
  const total = entries.length;
  const due = entries.filter((e) => isDueState(e.s.state)).length;
  const full = total >= LEMARI_CAPACITY;
  const matches = (s: CareStatus) => (filter === "semua" ? true : filter === "perlu" ? isDueState(s.state) : !isDueState(s.state));

  return (
    <div className="relative mx-auto max-w-5xl">
      {/* Mahkota lemari */}
      <div aria-hidden="true" className="relative mx-1 h-4 rounded-t-[1.75rem] sm:mx-0 sm:h-5" style={{ background: WOOD, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)" }} />
      <div
        className="relative rounded-b-[1.5rem] p-2.5 shadow-[0_40px_70px_-35px_rgba(42,23,72,0.9)] sm:p-4"
        style={{ background: "radial-gradient(120% 90% at 20% 0%, #4b2c7d 0%, #2a1748 55%, #1b0d30 100%)", outline: "1px dashed rgba(217,184,120,0.35)", outlineOffset: "-8px" }}
      >
        {/* Plakat kuningan + kapasitas */}
        <div className="flex justify-center pb-3 pt-1 sm:pb-4">
          <div className="relative rounded-lg px-6 py-2 text-center shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.7)] sm:px-9" style={{ background: BRASS }}>
            <span aria-hidden="true" className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#8a6a32]/60" />
            <span aria-hidden="true" className="absolute right-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#8a6a32]/60" />
            <p className="font-serif text-lg italic leading-tight text-[#3b2a10] sm:text-xl">Lemari {ownerName}</p>
            <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#5c4520] sm:text-[10px]">
              {total}/{LEMARI_CAPACITY} terisi{total ? ` · ${due ? `${due} perlu dirawat` : "semua terawat"}` : ""}
            </p>
            <span aria-hidden="true" className="mx-auto mt-1.5 block h-1 w-28 overflow-hidden rounded-full bg-[#5c4520]/25">
              <span className="block h-full rounded-full bg-[#5c4520]/70" style={{ width: `${Math.min(100, (total / LEMARI_CAPACITY) * 100)}%` }} />
            </span>
          </div>
        </div>

        {/* Bagian dalam berlapis beludru */}
        <div className="relative overflow-hidden rounded-[1.25rem]" style={{ backgroundImage: "url(/media/velvet.jpg)", backgroundSize: "cover", backgroundPosition: "center" }}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#24104a]/60" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 shadow-[inset_0_18px_36px_rgba(0,0,0,0.55),inset_0_-10px_24px_rgba(0,0,0,0.35)]" />

          <div className="relative">
            {filter !== "semua" && !entries.some((e) => matches(e.s)) && (
              <p className="px-6 py-16 text-center text-sm text-white/75">
                {filter === "perlu" ? "Tidak ada yang perlu dirawat. Semua kinclong ✨" : "Belum ada koleksi yang terawat. Tandai setelah dibersihkan."}
              </p>
            )}
            {SHELVES.map((sh) => {
              const list = entries.filter((e) => shelfOf(e.it) === sh.key);
              // Saat disaring, rak tanpa barang yang cocok disembunyikan.
              if (filter !== "semua" && !list.some((e) => matches(e.s))) return null;
              const empty = list.length === 0;
              return (
                <section key={sh.key} aria-label={`${sh.title}: ${list.length} barang`} className="relative px-3 pt-3 sm:px-5 sm:pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#3b2a10] shadow-[0_4px_10px_-6px_rgba(0,0,0,0.6)]" style={{ background: BRASS }}>
                      {sh.title}
                      <span className="rounded bg-[#3b2a10]/15 px-1.5 tabular-nums">{list.length}</span>
                    </p>
                    {!full && !empty && (
                      <button type="button" onClick={() => onAdd(sh.key)} aria-label={`Tambah ke ${sh.title.toLowerCase()}`} className="rounded-full px-2.5 py-1 text-xs font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white">
                        + Tambah
                      </button>
                    )}
                  </div>

                  {empty ? (
                    // Rak kosong: satu baris ringkas supaya lemari tidak terlalu panjang.
                    <button
                      type="button"
                      onClick={() => onAdd(sh.key)}
                      disabled={full}
                      className="mt-2 flex w-full items-center gap-3 rounded-2xl border border-dashed border-white/25 px-4 py-3 text-left text-white/60 transition-colors hover:border-white/50 hover:bg-white/5 hover:text-white disabled:pointer-events-none"
                    >
                      <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full border border-current">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">Rak ini masih kosong</span>
                        <span className="block truncate text-xs text-white/50">{sh.hint}</span>
                      </span>
                    </button>
                  ) : (
                    <div className={`relative mt-2 ${sh.key === "jam" ? "rounded-t-xl bg-black/25 shadow-[inset_0_8px_16px_rgba(0,0,0,0.5)]" : ""} ${sh.key === "lainnya" ? "rounded-xl border border-white/10 bg-white/[0.03]" : ""}`}>
                      <ShelfDecor shelf={sh.key} />
                      <ul className={`relative flex snap-x gap-3 overflow-x-auto px-1 pb-3 [scrollbar-width:none] sm:gap-5 [&::-webkit-scrollbar]:hidden ${sh.key === "kalung" ? "pt-0" : "pt-3"}`}>
                        {list.map(({ it, s }) => (
                          <li key={it.id} className="flex-shrink-0 snap-start">
                            <button
                              type="button"
                              onClick={() => onSelect(it.id)}
                              aria-label={`${it.name}: ${statusText(s)}`}
                              className="group flex flex-col items-center rounded-2xl px-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/70"
                            >
                              {sh.key === "kalung" && <Hook />}
                              <Piece name={it.name} type={asType(it.type)} photoUrl={it.photoUrl} status={s} statusLabel={statusText(s)} reminder={it.remindersOn} dim={!matches(s)} shape={sh.key} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {sh.key === "lainnya" && !empty && filter === "semua" && (
                    <p className="mt-2 text-[11px] leading-relaxed text-white/50">Mau dipindah ke rak lain? Ketuk barangnya → Ubah → pilih bentuknya.</p>
                  )}

                  {/* Laci jam: depan laci dengan pegangan */}
                  {sh.key === "jam" && !empty && (
                    <div aria-hidden="true" className="relative grid h-9 place-items-center rounded-b-xl" style={{ background: WOOD, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.15), 0 6px 12px -6px rgba(0,0,0,0.6)" }}>
                      <span className="h-1.5 w-16 rounded-full shadow-[0_2px_3px_rgba(0,0,0,0.5)]" style={{ background: BRASS }} />
                    </div>
                  )}

                  {/* Papan rak */}
                  <div aria-hidden="true" className="relative -mx-3 mt-3 h-3 sm:-mx-5" style={{ background: WOOD, boxShadow: "0 10px 16px -6px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.2)" }} />
                </section>
              );
            })}
            <div className="h-3" />
          </div>

          {/* Pintu: terbuka sekali saat halaman dimuat */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 flex">
            {(["l", "r"] as const).map((side) => (
              <div
                key={side}
                className={`relative h-full w-1/2 ${side === "l" ? "origin-left animate-door-l" : "origin-right animate-door-r"}`}
                style={{ background: "linear-gradient(180deg,#4b2c7d 0%,#2f1a50 60%,#22113a 100%)", boxShadow: side === "l" ? "inset -2px 0 0 rgba(0,0,0,0.4)" : "inset 2px 0 0 rgba(0,0,0,0.4)" }}
              >
                <div className="absolute inset-4 rounded-[1rem] border border-[#d9b878]/40 sm:inset-6">
                  <div className="absolute inset-3 rounded-[0.75rem] bg-gradient-to-br from-lavender/25 via-white/5 to-transparent" />
                </div>
                <span className={`absolute top-1/2 h-24 w-2 -translate-y-1/2 rounded-full shadow-[0_3px_6px_rgba(0,0,0,0.5)] ${side === "l" ? "right-3" : "left-3"}`} style={{ background: BRASS }} />
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Kaki lemari */}
      <div aria-hidden="true" className="flex justify-between px-8 sm:px-14">
        <span className="h-3 w-10 rounded-b-lg sm:h-4 sm:w-14" style={{ background: BRASS }} />
        <span className="h-3 w-10 rounded-b-lg sm:h-4 sm:w-14" style={{ background: BRASS }} />
      </div>

      {/* Keterangan warna cincin kilau */}
      <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-stone-500">
        {[
          ["#c9c6ee", "Kinclong"],
          ["#f3d38a", "Segera dirawat"],
          ["#f5b971", "Jadwal hari ini"],
          ["#fb7185", "Lewat jadwal"],
        ].map(([c, l]) => (
          <li key={l} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full ring-2 ring-white" style={{ background: c }} />
            {l}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-stone-400" />
          Belum ada catatan
        </li>
      </ul>
    </div>
  );
}

/** Pengait + rantai untuk gantungan kalung. */
function Hook({ faint = false }: { faint?: boolean }) {
  return (
    <span aria-hidden="true" className={`flex flex-col items-center ${faint ? "opacity-40" : ""}`}>
      <span className="h-2.5 w-2.5 rounded-b-full border-2 border-t-0 border-[#e3c98a]" />
      <span className="h-4 w-px bg-gradient-to-b from-[#e3c98a] to-[#e3c98a]/30" />
    </span>
  );
}

/** Hiasan khas tiap rak (di belakang barang). */
function ShelfDecor({ shelf }: { shelf: ShelfKey }) {
  switch (shelf) {
    case "kalung":
      // Batang kuningan tempat kalung digantung.
      return <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 rounded-full shadow-[0_3px_6px_rgba(0,0,0,0.5)]" style={{ background: BRASS }} />;
    case "anting":
      // Panel berlubang.
      return (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-3 top-1 rounded-xl border border-white/10"
          style={{ backgroundImage: "radial-gradient(rgba(0,0,0,0.45) 1.4px, transparent 1.8px)", backgroundSize: "14px 14px", backgroundColor: "rgba(255,255,255,0.04)" }}
        />
      );
    case "cincin":
      // Bantalan cincin bergaris.
      return (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-[26px] h-11 rounded-full shadow-[inset_0_4px_10px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.08)]"
          style={{ background: "repeating-linear-gradient(90deg, rgba(0,0,0,0.38) 0 3px, rgba(60,30,100,0.55) 3px 26px)" }}
        />
      );
    case "gelang":
      // Tiang horizontal tempat gelang dikalungkan.
      return <span aria-hidden="true" className="absolute inset-x-0 top-[44px] h-2 rounded-full shadow-[0_3px_6px_rgba(0,0,0,0.5)]" style={{ background: BRASS }} />;
    default:
      return null;
  }
}
