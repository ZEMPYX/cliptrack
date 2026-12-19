"use client";

import { useEffect, useRef, useState } from "react";
import { formatCompact, formatNumber } from "@/lib/format";
import { niceTicks } from "@/lib/ticks";

export interface ChartPoint {
  /** ISO date string. */
  date: string;
  value: number;
}

const HEIGHT = 240;
const PAD = { top: 16, right: 16, bottom: 28, left: 52 };

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/**
 * Single-series area chart of total views over time, with a crosshair tooltip.
 * One series, so no legend; the title says what's plotted. A table view sits below.
 */
export function ViewsChart({ points, label }: { points: ChartPoint[]; label: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (points.length === 0) return null;

  const ticks = niceTicks(Math.max(...points.map((p) => p.value)));
  const max = ticks[ticks.length - 1];
  const innerW = width - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;

  // X is a real time scale, so uneven gaps between view checks show as uneven gaps.
  const times = points.map((p) => new Date(p.date).getTime());
  const t0 = times[0];
  const span = times[times.length - 1] - t0;
  const xt = (t: number) => PAD.left + (span === 0 ? innerW / 2 : ((t - t0) / span) * innerW);
  const x = (i: number) => xt(times[i]);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join("");
  const area = `${line}L${x(points.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;

  // Evenly spaced date labels, one per ~90px, skipping repeats on short spans.
  const labelCount = Math.max(1, Math.floor(innerW / 90));
  const xLabels: Array<{ t: number; text: string }> = [];
  for (let i = 0; i <= labelCount; i++) {
    const t = span === 0 ? t0 : t0 + (i / labelCount) * span;
    const text = dayLabel(new Date(t).toISOString());
    if (!xLabels.some((l) => l.text === text)) xLabels.push({ t, text });
    if (span === 0) break;
  }

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = PAD.left + ((e.clientX - rect.left) / rect.width) * innerW;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    setHover(best);
  }

  const h = hover == null ? null : points[hover];

  return (
    <div>
      <div ref={wrapRef} className="relative">
        <svg width={width} height={HEIGHT} role="img" aria-label={label} className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--gridline)" />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--text-secondary)">
                {formatCompact(t)}
              </text>
            </g>
          ))}
          {xLabels.map((l, i) => (
            <text
              key={l.text}
              x={xt(l.t)}
              y={HEIGHT - 8}
              textAnchor={xLabels.length > 1 && i === xLabels.length - 1 ? "end" : xLabels.length > 1 && i === 0 ? "start" : "middle"}
              fontSize="11"
              fill="var(--text-secondary)"
            >
              {l.text}
            </text>
          ))}
          <path d={area} fill="var(--series-1)" fillOpacity={0.12} />
          <path d={line} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" />
          {h && hover != null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--text-secondary)" strokeDasharray="3 3" />
              <circle cx={x(hover)} cy={y(h.value)} r={5} fill="var(--series-1)" stroke="var(--surface-1)" strokeWidth={2} />
            </g>
          )}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={innerW}
            height={innerH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
        {h && hover != null && (
          <div
            className="card pointer-events-none absolute px-3 py-2 text-xs shadow-sm"
            style={{
              left: Math.min(x(hover) + 12, width - 150),
              top: Math.max(0, y(h.value) - 52),
            }}
          >
            <div className="text-ink-2">{dayLabel(h.date)}</div>
            <div className="font-semibold">{formatNumber(h.value)} views</div>
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-ink-2">Show as table</summary>
        <table className="data-table mt-2">
          <thead>
            <tr>
              <th>Date</th>
              <th className="num">Views</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.date}>
                <td>{dayLabel(p.date)}</td>
                <td className="num">{formatNumber(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
