"use client";

import { useState } from "react";
import VideoCard, { type CardProgress, type CardVideo } from "./VideoCard";
import { Rail } from "./ui";
import { isVerticalVideo } from "../../../lib/video";

export type HubEntry = { video: CardVideo; progress?: CardProgress; likeCount?: number };
export type HubGroup = { key: string; label: string; entries: HubEntry[] };

/** Satu rak video dengan tab: Terbaru, Populer, dan tiap kategori. */
export default function VideoHub({ groups }: { groups: HubGroup[] }) {
  const usable = groups.filter((g) => g.entries.length > 0);
  const [active, setActive] = useState(usable[0]?.key ?? "");
  const current = usable.find((g) => g.key === active) ?? usable[0];
  if (!current) return null;

  return (
    <div>
      <div className="-mx-4 mb-5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
        <div role="tablist" aria-label="Kategori video" className="flex w-max gap-1 rounded-full bg-white p-1 shadow-sm dark:bg-stone-900">
          {usable.map((g) => (
            <button
              key={g.key}
              type="button"
              role="tab"
              aria-selected={g.key === current.key}
              onClick={() => setActive(g.key)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                g.key === current.key ? "bg-ink text-white dark:bg-white dark:text-ink" : "text-stone-500 hover:text-ink dark:hover:text-white"
              }`}
            >
              {g.label}
              <span className={`text-xs ${g.key === current.key ? "text-white/60 dark:text-ink/50" : "text-stone-400"}`}>{g.entries.length}</span>
            </button>
          ))}
        </div>
      </div>

      <div key={current.key} role="tabpanel" className="animate-rise [animation-duration:400ms]">
        <Rail>
          {current.entries.map(({ video, progress, likeCount }) => (
            <div key={video.id} className={`snap-start ${isVerticalVideo(video) ? "w-[44vw] max-w-[200px] sm:w-[190px]" : "w-[280px] sm:w-[320px]"}`}>
              <VideoCard video={video} progress={progress} likeCount={likeCount} />
            </div>
          ))}
        </Rail>
      </div>
    </div>
  );
}
