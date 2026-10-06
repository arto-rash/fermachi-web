import React from "react";
import { Card } from "./ui";

export type DonutSegment = { label: string; value: number; color: string };

/**
 * Lightweight SVG donut chart + legend (no chart library). Segments are drawn
 * with stroke-dasharray arcs; the centre shows the total. Server-safe.
 */
export function DonutChart({
  title,
  segments,
  emptyLabel,
}: {
  title: string;
  segments: DonutSegment[];
  emptyLabel: string;
}) {
  const data = segments.filter((s) => s.value > 0);
  const total = data.reduce((s, d) => s + d.value, 0);

  const size = 132;
  const thickness = 16;
  const r = (size - thickness) / 2;
  const circ = 2 * Math.PI * r;
  const lengths = data.map((d) => (d.value / total) * circ);
  // Cumulative start offset for each arc (no render-time mutation).
  const offsets = lengths.map((_, i) => lengths.slice(0, i).reduce((s, l) => s + l, 0));
  // A small surface gap between segments so adjacent fills never touch.
  const gap = data.length > 1 ? 3 : 0;

  return (
    // h-full: in a row of cards it matches its neighbour's height.
    <Card className="p-5 card-hover h-full">
      <div className="text-sm font-semibold mb-4">{title}</div>
      {total === 0 ? (
        <div className="py-8 text-center text-sm text-[var(--muted)]">{emptyLabel}</div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
              <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef1ea" strokeWidth={thickness} />
              {data.map((d, i) => (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={d.color}
                  strokeWidth={thickness}
                  strokeDasharray={`${Math.max(lengths[i] - gap, 1.5)} ${circ}`}
                  strokeDashoffset={-(offsets[i] + gap / 2)}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-2xl font-bold leading-none tabular-nums">{total}</div>
            </div>
          </div>
          <ul className="w-full space-y-1.5">
            {data.map((d, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: d.color }} />
                <span className="truncate flex-1">{d.label}</span>
                <span className="text-[var(--muted)] tabular-nums">{d.value}</span>
                <span className="text-[11px] text-[var(--muted)] tabular-nums w-9 text-right">
                  {Math.round((d.value / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
