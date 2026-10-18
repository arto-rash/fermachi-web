import React from "react";

interface SparkProps {
  data: number[];
  height?: number;
  stroke?: string;
  fill?: string;
}

export function Sparkline({
  data,
  height = 56,
  stroke = "#2d4a1e",
  fill = "rgba(31,107,58,0.12)",
}: SparkProps) {
  if (data.length === 0) return null;
  const w = 100;
  const h = 30;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const step = w / (data.length - 1 || 1);
  const points = data
    .map((v, i) => `${(i * step).toFixed(2)},${(h - ((v - min) / range) * h).toFixed(2)}`)
    .join(" ");
  const area = `0,${h} ${points} ${w},${h}`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      style={{ width: "100%", height }}
    >
      <polygon points={area} fill={fill} />
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth="1.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface BarProps {
  /** `label` is the (possibly thinned) axis text; `title` is the full name
   *  shown in the hover tooltip when the axis label is left empty. */
  data: { label: string; value: number; title?: string }[];
  height?: number;
  color?: string;
  /** Print the value above every bar. Defaults to on for ≤16 bars. */
  showValues?: boolean;
}

export function BarChart({ data, height = 180, color = "#2d4a1e", showValues }: BarProps) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const values = showValues ?? data.length <= 16;
  return (
    <div className="relative flex items-end gap-1.5 sm:gap-2" style={{ height }}>
      {/* Shared baseline above the label row (label h-4 + mt-1 = 20px). */}
      <div className="pointer-events-none absolute inset-x-0 bottom-5 h-px bg-[var(--border)]" />
      {data.map((d, i) => (
        <div key={i} className="group relative flex-1 min-w-0 h-full flex flex-col items-center">
          {/* The bar scales inside its own full-height track; a percentage
              against the auto-height column would collapse to minHeight. */}
          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-end">
            {values && d.value > 0 && (
              <span className="mb-0.5 text-[10px] leading-none text-[var(--muted)]">{d.value}</span>
            )}
            <div
              className="w-full rounded-t-md"
              style={{
                height: `${(d.value / max) * (values ? 88 : 100)}%`,
                background: color,
                opacity: 0.85,
                minHeight: d.value > 0 ? 4 : 2,
                flexShrink: 0,
              }}
            />
          </div>
          {/* Every column reserves the same label row, so all bars share one
              baseline whether or not this tick is labelled. */}
          <span className="mt-1 h-4 leading-4 text-[10px] text-[var(--muted)] truncate max-w-full">
            {d.label || " "}
          </span>
          {/* Exact value on hover (the axis only labels every few buckets). */}
          <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-10 hidden group-hover:block whitespace-nowrap rounded-md bg-[var(--foreground)] px-2 py-1 text-[11px] font-semibold text-[var(--background)] shadow-md">
            {(d.title || d.label) ? `${d.title || d.label}: ` : ""}
            {d.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Donut({
  segments,
  size = 140,
  thickness = 18,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`translate(${size / 2}, ${size / 2}) rotate(-90)`}>
          <circle r={r} fill="none" stroke="#eef1ea" strokeWidth={thickness} />
          {segments.map((s, i) => {
            const len = (s.value / total) * c;
            const el = (
              <circle
                key={i}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={thickness}
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
        </g>
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="central"
          className="font-semibold"
          fontSize={size * 0.18}
          fill="#0f1a14"
        >
          {total}
        </text>
      </svg>
      <ul className="space-y-1.5 text-sm">
        {segments.map((s, i) => (
          <li key={i} className="flex items-center gap-2">
            <span
              className="dot"
              style={{ background: s.color, width: 10, height: 10 }}
            />
            <span className="text-[var(--muted)]">{s.label}</span>
            <span className="ml-auto font-medium">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
