"use client";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-plum">
      Cetak sekarang
    </button>
  );
}
