import type { Platform } from "@/db/schema";
import { formatCompact, formatNumber } from "@/lib/format";
import { PLATFORM_LABELS } from "@/lib/platforms";

/**
 * Views per platform as horizontal bars. Bars are sorted, so one color is
 * enough; each bar carries its value as a direct label and a hover tooltip.
 */
export function PlatformBars({ rows }: { rows: Array<{ platform: Platform; views: number; clips: number }> }) {
  const max = Math.max(1, ...rows.map((r) => r.views));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.platform} className="group relative">
          <div className="mb-1 flex justify-between text-sm">
            <span>{PLATFORM_LABELS[r.platform]}</span>
            <span className="font-medium">{formatCompact(r.views)}</span>
          </div>
          <div className="h-2.5 w-full rounded-full" style={{ background: "var(--gridline)" }}>
            <div
              className="h-full rounded-full"
              style={{ width: `${(r.views / max) * 100}%`, background: "var(--series-1)" }}
            />
          </div>
          <div className="card pointer-events-none absolute right-0 -top-9 z-10 hidden px-2.5 py-1.5 text-xs shadow-sm group-hover:block">
            {formatNumber(r.views)} views · {r.clips} {r.clips === 1 ? "clip" : "clips"}
          </div>
        </li>
      ))}
    </ul>
  );
}
