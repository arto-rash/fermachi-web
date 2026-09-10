"use client";

import { useEffect, useState } from "react";
import { useT } from "./LocaleProvider";

/**
 * Time left until an ISO instant, corrected by the API's clock: `serverNow`
 * comes from the same payload as `to`, so a device whose clock is off still
 * shows the real remaining time. The server render uses `initialSecondsLeft`
 * (no hydration mismatch and no clock read during render); the browser takes
 * over on the first tick.
 */
export function Countdown({
  to,
  serverNow,
  initialSecondsLeft,
  compact = false,
  onZero,
  className = "",
}: {
  to: string | null;
  serverNow?: string | null;
  initialSecondsLeft?: number;
  /** "2g 3s" on cards, "2g 03:14:05" on the detail panel. */
  compact?: boolean;
  onZero?: () => void;
  className?: string;
}) {
  const t = useT();
  // null until the browser's first tick. Held together so a re-sync of the
  // offset and the clock always land in the same render.
  const [clock, setClock] = useState<{ now: number; offset: number } | null>(null);

  useEffect(() => {
    // Re-reads the offset whenever a fresh payload arrives, then ticks.
    const sync = () =>
      setClock((prev) => {
        const now = Date.now();
        return { now, offset: serverNow ? Date.parse(serverNow) - now : (prev?.offset ?? 0) };
      });
    const first = setTimeout(sync, 0);
    const id = setInterval(() => setClock((prev) => ({ now: Date.now(), offset: prev?.offset ?? 0 })), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [serverNow]);

  const target = to ? Date.parse(to) : NaN;
  const seconds =
    clock === null
      ? Math.max(0, Math.floor(initialSecondsLeft ?? 0))
      : Number.isFinite(target)
        ? Math.max(0, Math.floor((target - (clock.now + clock.offset)) / 1000))
        : 0;
  const zero = clock !== null && seconds === 0;

  useEffect(() => {
    if (zero) onZero?.();
    // The callback identity changes every render in most callers; the moment
    // the clock hits zero is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zero]);

  if (!to) return null;

  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  let text: string;
  if (zero) {
    text = t.auction.ended;
  } else if (compact) {
    text =
      d > 0
        ? `${d}${t.auction.dayShort} ${h}${t.auction.hourShort}`
        : h > 0
          ? `${h}${t.auction.hourShort} ${m}${t.auction.minuteShort}`
          : `${m}:${pad(s)}`;
  } else {
    text = d > 0 ? `${d}${t.auction.dayShort} ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  // Under ten minutes the number turns urgent.
  const urgent = !zero && seconds > 0 && seconds < 600;

  return (
    <span className={`tabular-nums ${urgent ? "text-[var(--danger)]" : ""} ${className}`} suppressHydrationWarning>
      {text}
    </span>
  );
}
