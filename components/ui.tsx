import React from "react";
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
/**
 * Stroke icons in the same visual language as the AppShell nav paths. These
 * replaced the color emoji that used to sit on the home tiles: emoji render
 * differently on every OS and read as filler, not product.
 */
const ICON_PATHS = {
  tractor: "M3 16.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0zM14.5 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0zM10 16.5h4.5M5 13V8h6l2.5 5M12 8V5h3.5L17 10.5",
  leaf: "M6 19C6 10.5 12.5 5 20 4.5 20 13 15 19 7.5 19H6zM6 19c2-5 5.5-8.5 10-10.5",
  basket: "M4 9.5h16M6 9.5 7.5 20h9L18 9.5M9.5 9.5 12 4l2.5 5.5",
  cart: "M3 4.5h2.2L7.5 16h10.6L21 8H6.3M9.8 20.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM16.8 20.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z",
  megaphone: "M4 10.5v3a1 1 0 0 0 1 1h2.5L14 19V5l-6.5 4.5H5a1 1 0 0 0-1 1zM17.5 9s1.5 1 1.5 3-1.5 3-1.5 3",
  tag: "M3.5 3.5H11l9.5 9.5-7.5 7.5-9.5-9.5v-7.5zM7.6 7.6h.01",
  map: "M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13l-5.5 2-6-2zM9 4.5v13M15 6.5v13",
  wrench: "M14.5 6.5a4.3 4.3 0 0 0-5.7 5.7L3.5 17.5l3 3 5.3-5.3a4.3 4.3 0 0 0 5.7-5.7L14 13l-3-3 3.5-3.5z",
  chat: "M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2.3-2.8a8.5 8.5 0 1 1 14.2-5.7z",
  coins: "M12 3.5c3.9 0 7 1.2 7 2.75S15.9 9 12 9 5 7.8 5 6.25 8.1 3.5 12 3.5zM5 6.5v5.5c0 1.55 3.1 2.75 7 2.75s7-1.2 7-2.75V6.5M5 12v5.5c0 1.55 3.1 2.75 7 2.75s7-1.2 7-2.75V12",
  pin: "M12 21s-6.5-5.7-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.3 12 21 12 21zM12 12.4a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  seedling: "M12 21v-8M12 13c0-4.2 3.2-7 7.5-7 0 4.2-3.2 7-7.5 7zM12 13c0-3-2.3-5-5.5-5 0 3 2.3 5 5.5 5z",
  // Admin surfaces
  shield: "M12 3l7.5 3v5.5c0 4.7-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.8-7.5-9.5V6L12 3zM8.8 12l2.2 2.2 4.2-4.4",
  users: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0",
  card: "M3 6.5h18v11H3v-11zM3 10h18M6.5 14h4",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  doc: "M6 3h7l5 5v13H6V3zM13 3v5h5M9 13h6M9 17h6",
  image: "M3.5 5h17v14h-17V5zM3.5 16l4.5-4.5 3.5 3.5 3-3 6 6M8.5 10a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6z",
  // Six broad teeth rather than the twenty-point cog that was here: at 16-22px
  // the fine notches collapsed into a blob with a bite out of it.
  gear: "M12 9.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zM12 2.9v2.4M12 18.7v2.4M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M2.9 12h2.4M18.7 12h2.4M5.6 18.4l1.7-1.7M16.7 7.3l1.7-1.7",
  alert: "M12 3.5 21 19H3l9-15.5zM12 10v4M12 17h.01",
  chart: "M4 4v16h16M8 16v-5M12.5 16V8M17 16v-3",
  plus: "M12 5v14M5 12h14",
  funnel: "M4 5h16l-6 7v6.5l-4-2.2V12L4 5z",
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function Icon({
  name,
  size = 22,
  strokeWidth = 1.9,
  className = "",
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`inline-block shrink-0 ${className}`}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

export function Chevron({
  dir = "right",
  size = 16,
  className = "",
}: {
  dir?: "left" | "right" | "up" | "down";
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
      <path
        d={
          {
            left: "m15 18-6-6 6-6",
            right: "m9 18 6-6-6-6",
            up: "m6 15 6-6 6 6",
            down: "m6 9 6 6 6-6",
          }[dir]
        }
      />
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
  /** Profile photo URL; falls back to a drawn figure when absent. */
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
  // Initials fall apart on company names: '"Toxumçuluq və tingçilik" MMC'
  // starts with a quote mark and its second word is a conjunction, so the
  // avatar read '"V'. A drawn figure says "person we have no photo of" without
  // pretending to abbreviate anything.
  const tint = AVATAR_TINTS[Math.abs(hashString(name)) % AVATAR_TINTS.length];

  return (
    <div
      className="rounded-full flex items-center justify-center shrink-0 overflow-hidden"
      style={{ width: size, height: size, background: tint.bg, color: tint.fg }}
      role="img"
      aria-label={name}
    >
      <FarmerGlyph size={Math.round(size * 0.62)} />
    </div>
  );
}

/** Muted tones, same family as the listing placeholder tints. */
const AVATAR_TINTS: { bg: string; fg: string }[] = [
  { bg: "#e3f3e7", fg: "#1f6b3a" },
  { bg: "#dfeaf8", fg: "#215a91" },
  { bg: "#fbedd2", fg: "#96631a" },
  { bg: "#efe6f7", fg: "#63438c" },
  { bg: "#fbe1de", fg: "#96301f" },
  { bg: "#dcf1ef", fg: "#186a63" },
];

/** Stable so the same name always gets the same tint. */
function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  return h;
}

/**
 * A farmer in a brimmed hat: hat, face and shoulders.
 *
 * This is Material Design Icons' `account-cowboy-hat-outline` (Apache-2.0),
 * inlined as a single path so web renders exactly what the mobile app draws
 * from the same set. Hand-drawing it turned to mush at avatar sizes; a glyph
 * designed for 24px does not.
 */
export function FarmerGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 4C18.4 4 18 4.4 18 5V6H16.5L15.1 3C15 2.8 14.9 2.6 14.7 2.5C14.2 2 13.4 1.9 12.7 2.2L12 2.4L11.3 2.1C10.6 1.8 9.8 1.9 9.3 2.4C9.1 2.6 9 2.8 8.9 3L7.5 6H6V5C6 4.4 5.6 4 5 4S4 4.4 4 5V6C4 7.1 4.9 8 6 8H18C19.1 8 20 7.1 20 6V5C20 4.5 19.6 4 19 4M4 22V19C4 16.33 9.33 15 12 15S20 16.33 20 19V22H4M18.1 20.1V19C18.1 18.36 14.97 16.9 12 16.9S5.9 18.36 5.9 19V20.1H18.1M16 9V10C16 12.21 14.21 14 12 14S8 12.21 8 10V9H10V10C10 11.11 10.9 12 12 12S14 11.11 14 10V9H16Z" />
    </svg>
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
    // h-full + flex so a row of stats is the same height whether or not each
    // one has a hint under it. Without this the two cards carrying a hint stood
    // taller than their neighbours and the row looked broken.
    <Card className="p-5 card-hover h-full flex flex-col">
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
      {/* Reserve the hint line even when empty, so the numbers sit on one
          baseline across the row. */}
      <div className="text-xs text-[var(--muted)] mt-1 min-h-4">{hint ?? ""}</div>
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

/**
 * Mirrors the app's EmptyState: optional icon tile and an action, so a screen
 * with nothing on it can offer the one thing to do next instead of a dead end.
 */
export function Empty({
  title,
  hint,
  icon,
  action,
}: {
  /** Optional: on pages whose header already says the list is empty, the card
   *  shouldn't repeat it, so it carries the hint and the action alone. */
  title?: string;
  hint?: string;
  icon?: IconName;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-12">
      {icon ? (
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf2e6] text-[var(--primary)]">
          <Icon name={icon} size={26} />
        </span>
      ) : (
        <div className="text-3xl mb-2 opacity-60">·</div>
      )}
      {title && <div className="font-medium">{title}</div>}
      {hint && <div className="text-sm text-[var(--muted)] mt-1">{hint}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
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
