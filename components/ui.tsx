import React from "react";
import { initials } from "@/lib/format";
import { CountUp } from "./CountUp";

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`card ${className}`}>{children}</div>;
}

/**
 * Modern chevron, replacing the dated long unicode arrows (← →) used for
 * back/forward affordances across the app. Inherits color via currentColor.
 */
export function Chevron({
  dir = "right",
  size = 16,
  className = "",
}: {
  dir?: "left" | "right";
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`inline-block shrink-0 ${className}`}
    >
      <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-5 border-b border-[var(--border)]">
      <div>
        <h3 className="font-semibold text-base leading-tight">{title}</h3>
        {subtitle && (
          <p className="text-xs text-[var(--muted)] mt-0.5">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

type BadgeTone = "green" | "amber" | "red" | "blue" | "gray";

export function Badge({
  tone = "gray",
  children,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export { StatusBadge } from "./StatusBadge";

export function Avatar({
  name,
  color = "#1f6b3a",
  size = 32,
  src,
}: {
  name: string;
  color?: string;
  size?: number;
  /** Profile photo URL; falls back to initials when absent. */
  src?: string | null;
}) {
  if (src) {
    return (
      // Plain <img> on purpose – avoids next/image remote-host config.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        className="rounded-full object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="rounded-full flex items-center justify-center font-semibold text-white shrink-0"
      style={{
        width: size,
        height: size,
        background: color,
        fontSize: size * 0.4,
      }}
      aria-label={name}
    >
      {initials(name)}
    </div>
  );
}

export function Stat({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  delta?: { value: string; positive?: boolean };
  hint?: string;
}) {
  return (
    <Card className="p-5 card-hover">
      <div className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <div className="stat-num text-[30px] leading-none font-bold">
          {typeof value === "number" ? <CountUp value={value} /> : value}
        </div>
        {delta && (
          <span
            className={`text-xs font-medium ${
              delta.positive ? "text-[var(--primary)]" : "text-[var(--danger)]"
            }`}
          >
            {delta.positive ? "▲" : "▼"} {delta.value}
          </span>
        )}
      </div>
      {hint && <div className="text-xs text-[var(--muted)] mt-1">{hint}</div>}
    </Card>
  );
}

export function Field({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-xs text-[var(--muted)] uppercase tracking-wide">
        {label}
      </div>
      <div className="text-sm font-medium mt-0.5">{value}</div>
    </div>
  );
}

export function Empty({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="text-center py-12">
      <div className="text-3xl mb-2 opacity-60">·</div>
      <div className="font-medium">{title}</div>
      {hint && <div className="text-sm text-[var(--muted)] mt-1">{hint}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "primary",
}: {
  value: number;
  tone?: "primary" | "accent" | "danger";
}) {
  const colors = {
    primary: "var(--primary)",
    accent: "var(--accent)",
    danger: "var(--danger)",
  };
  return (
    <div
      className="h-1.5 w-full rounded-full overflow-hidden"
      style={{ background: "#e7eae3" }}
    >
      <div
        className="h-full rounded-full"
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          background: colors[tone],
          transition: "width 200ms ease",
        }}
      />
    </div>
  );
}
