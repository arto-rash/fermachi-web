"use client";

import { useMemo } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { fmtMonthYear, weekdayLabels } from "@/lib/format";
import { Icon } from "./ui";

export type Ym = { y: number; m: number };

export type DayState = {
  disabled?: boolean;
  /** A picked day (a single date, or a range's ends). */
  selected?: boolean;
  /** Strictly between a range's ends: tinted. */
  inRange?: boolean;
  /** Which end of a range this day is, for the tint's half. */
  edge?: "start" | "end";
};

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const dateOnly = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** "YYYY-MM-DD" ↔ a local Date (never through UTC, which shifts the day). */
export function parseYmd(v: string): Date {
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * One month of days, Monday first, with ‹ › to move between months. The
 * caller says how each day looks (disabled, picked, inside a range) and what
 * a tap does. Shared by every calendar in the app (DatePicker,
 * DateRangeField, DateTimePicker, the admin's DateRangePicker).
 */
export function MonthGrid({
  month,
  onMonth,
  dayState,
  onPick,
  onHover,
  min,
  max,
}: {
  month: Ym;
  onMonth: (next: Ym) => void;
  dayState: (d: Date) => DayState;
  onPick: (d: Date) => void;
  onHover?: (d: Date | null) => void;
  /** Months before `min` / after `max` can't be reached with the arrows. */
  min?: Date | null;
  max?: Date | null;
}) {
  const { locale } = useLocale();
  const weekdays = useMemo(() => weekdayLabels(locale), [locale]);
  const first = new Date(month.y, month.m, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(month.y, month.m + 1, 0).getDate();
  const today = new Date();
  const canBack = !min || new Date(month.y, month.m, 0) >= dateOnly(min);
  const canForward = !max || new Date(month.y, month.m + 1, 1) <= dateOnly(max);

  const step = (delta: number) => {
    const d = new Date(month.y, month.m + delta, 1);
    onMonth({ y: d.getFullYear(), m: d.getMonth() });
  };
  const nav =
    "flex h-10 w-10 items-center justify-center rounded-full text-[var(--primary)] transition-colors hover:bg-[var(--border-soft)] disabled:pointer-events-none disabled:opacity-30";

  return (
    <div onMouseLeave={() => onHover?.(null)}>
      <div className="mb-1 flex items-center justify-between">
        <button type="button" className={nav} onClick={() => step(-1)} disabled={!canBack} aria-label="‹">
          <Icon name="chevronForward" size={18} className="rotate-180" />
        </button>
        <span className="text-[15px] font-bold capitalize">{fmtMonthYear(first, locale)}</span>
        <button type="button" className={nav} onClick={() => step(1)} disabled={!canForward} aria-label="›">
          <Icon name="chevronForward" size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7">
        {weekdays.map((w, i) => (
          <span key={i} className="py-1 text-center text-[11px] font-semibold text-[var(--muted)]">
            {w}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const d = new Date(month.y, month.m, i + 1);
          const s = dayState(d);
          const isToday = sameDay(d, today);
          // The range tint runs edge to edge between the ends; an end only
          // tints its inner half.
          const tint = s.inRange
            ? "bg-[var(--primary-soft)]"
            : s.edge === "start"
              ? "bg-[linear-gradient(90deg,transparent_50%,var(--primary-soft)_50%)]"
              : s.edge === "end"
                ? "bg-[linear-gradient(90deg,var(--primary-soft)_50%,transparent_50%)]"
                : "";
          return (
            <span key={i} className={`flex justify-center ${tint}`}>
              <button
                type="button"
                disabled={s.disabled}
                onClick={() => onPick(d)}
                onMouseEnter={() => onHover?.(d)}
                aria-pressed={s.selected || undefined}
                aria-label={d.toLocaleDateString(locale === "az" ? "az-Latn-AZ" : locale)}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-[14px] tabular-nums transition-colors ${
                  s.selected
                    ? "bg-[var(--primary)] font-bold text-[var(--primary-foreground)]"
                    : s.disabled
                      ? "cursor-not-allowed text-[var(--muted-soft)]"
                      : isToday
                        ? "font-bold text-[var(--primary)] ring-1 ring-inset ring-[var(--primary)] hover:bg-[var(--border-soft)]"
                        : "text-[var(--foreground)] hover:bg-[var(--border-soft)]"
                }`}
              >
                {i + 1}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
