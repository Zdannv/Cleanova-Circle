"use client";

import { useState } from "react";

export default function CopyButton({ text, label = "Salin" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard tidak tersedia */
        }
      }}
      className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold transition-colors hover:border-ink dark:border-stone-700 dark:hover:border-white"
    >
      {copied ? "Tersalin ✓" : label}
    </button>
  );
}
