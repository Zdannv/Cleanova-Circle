import { formatDateTimeID } from "../lib/order-status";
import { isTrackingProblem, trackingLabel, type TrackingEvent, type TrackingInfo } from "../lib/tracking-info";

function Event({ e, latest }: { e: TrackingEvent; latest: boolean }) {
  const problem = isTrackingProblem(e.status);
  return (
    <li className="relative pb-5 pl-7 last:pb-0">
      <span aria-hidden="true" className="absolute bottom-0 left-[5px] top-3 w-px bg-stone-200 [li:last-child>&]:hidden" />
      <span
        aria-hidden="true"
        className={`absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full ${latest ? (problem ? "bg-rose-500 ring-4 ring-rose-100" : "bg-plum ring-4 ring-lavender-soft") : "bg-stone-300"}`}
      />
      <p className={`text-sm font-semibold ${latest ? (problem ? "text-rose-700" : "text-ink") : "text-stone-600"}`}>{trackingLabel(e.status)}</p>
      {e.note && <p className="mt-0.5 text-sm leading-relaxed text-stone-500">{e.note}</p>}
      {e.at && <p className="mt-0.5 text-xs text-stone-400">{formatDateTimeID(new Date(e.at))}</p>}
    </li>
  );
}

/** Riwayat perjalanan paket, terbaru di atas. Lebih dari `visible` kejadian dilipat. */
export default function TrackingTimeline({ info, visible = 3 }: { info: TrackingInfo; visible?: number }) {
  if (info.history.length === 0) return <p className="text-sm text-stone-500">{trackingLabel(info.status)}</p>;
  const head = info.history.slice(0, visible);
  const rest = info.history.slice(visible);
  return (
    <div>
      <ol>
        {head.map((e, i) => (
          <Event key={i} e={e} latest={i === 0} />
        ))}
      </ol>
      {rest.length > 0 && (
        <details className="group mt-4">
          <summary className="cursor-pointer list-none text-sm font-semibold text-plum hover:underline [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Lihat {rest.length} riwayat sebelumnya</span>
            <span className="hidden group-open:inline">Sembunyikan riwayat</span>
          </summary>
          <ol className="mt-4">
            {rest.map((e, i) => (
              <Event key={i} e={e} latest={false} />
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
