"use client";

import { useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import { fmtMonthYear, weekdayLabels } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

const MINUTE_STEP = 5;
const QUICK_HOURS = [8, 10, 12, 14, 16];
const pad = (n: number) => String(n).padStart(2, "0");
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const dateOnly = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** "12 Avqust, 08:00": the app's fmtWhenSummary. */
export function whenSummary(d: Date, locale: Locale) {
  const month = fmtMonthYear(d, locale).split(" ")[0];
  return `${d.getDate()} ${month}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * The app's WhenPicker (widgets/when_picker.dart): a row showing the chosen
 * day and time that expands, in place, into a month calendar (past days off)
 * and a time card with quick hours and +/- steppers.
 */
export function WhenPicker({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const t = useT();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: value.getFullYear(), m: value.getMonth() });
  const [today] = useState(() => new Date());
  const min = dateOnly(today);

  const first = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // Monday first
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const set = (y: number, m: number, d: number, h: number, mi: number) => onChange(new Date(y, m, d, h, mi));
  const setTime = (h: number, mi: number) => set(value.getFullYear(), value.getMonth(), value.getDate(), h, mi);
  const shift = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const navBtn = (icon: "chevronForward" | "minus" | "plus", onClick: () => void, label: string, flip = false) => (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-8 w-[34px] place-items-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--primary)]"
    >
      <Icon name={icon} size={18} className={flip ? "rotate-180" : ""} />
    </button>
  );

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex w-full items-center gap-2 rounded-[10px] border-[1.5px] bg-[var(--card)] p-3 text-left ${
          open ? "border-[var(--primary)]" : "border-[var(--border)]"
        }`}
      >
        <Icon name="calendar" size={20} className="text-[var(--primary)]" />
        <span className="flex-1 text-[15px] font-bold">{whenSummary(value, locale)}</span>
        <Icon name="chevronDown" size={18} className={`text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="mt-2 space-y-3">
          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-3">
            <div className="flex items-center gap-2">
              <span className="flex-1 text-[15px] font-bold">{fmtMonthYear(new Date(view.y, view.m, 1), locale)}</span>
              {navBtn("chevronForward", () => shift(-1), "Previous month", true)}
              {navBtn("chevronForward", () => shift(1), "Next month")}
            </div>
            <div className="mt-2 grid grid-cols-7 text-center text-xs text-[var(--muted-soft)]">
              {weekdayLabels(locale).map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7">
              {cells.map((day, i) => {
                if (day == null) return <span key={i} />;
                const d = new Date(view.y, view.m, day);
                const disabled = dateOnly(d) < min;
                const sel = sameDay(d, value);
                const isToday = sameDay(d, today);
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={disabled}
                    onClick={() => set(view.y, view.m, day, value.getHours(), value.getMinutes())}
                    className={`m-0.5 grid aspect-square place-items-center rounded-lg text-[13px] ${
                      sel
                        ? "bg-[var(--primary)] font-bold text-[var(--primary-foreground)]"
                        : disabled
                          ? "text-[var(--border)]"
                          : isToday
                            ? "border-[1.5px] border-[var(--primary)] font-bold text-[var(--primary)]"
                            : "font-medium hover:bg-[var(--border-soft)]"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-3">
            <div className="flex items-center">
              <span className="flex-1 text-xs font-semibold uppercase tracking-[0.5px] text-[var(--muted)]">{t.bookFlow.time}</span>
              <span className="text-[28px] font-extrabold tracking-[1px] tabular-nums">
                {pad(value.getHours())}:{pad(value.getMinutes())}
              </span>
            </div>
            <div className="mt-2 flex gap-2">
              {QUICK_HOURS.map((h) => {
                const on = value.getHours() === h && value.getMinutes() === 0;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setTime(h, 0)}
                    className={`flex-1 rounded-lg py-[9px] text-xs font-semibold ${
                      on ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "border border-[var(--border)] bg-[var(--card)]"
                    }`}
                  >
                    {pad(h)}:00
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-center text-lg font-extrabold tabular-nums">
              {navBtn("minus", () => setTime((value.getHours() + 23) % 24, value.getMinutes()), "-1h")}
              <span className="w-9 text-center">{pad(value.getHours())}</span>
              {navBtn("plus", () => setTime((value.getHours() + 1) % 24, value.getMinutes()), "+1h")}
              <span className="px-1.5">:</span>
              {navBtn("minus", () => setTime(value.getHours(), (value.getMinutes() - MINUTE_STEP + 60) % 60), "-5m")}
              <span className="w-9 text-center">{pad(value.getMinutes())}</span>
              {navBtn("plus", () => setTime(value.getHours(), (value.getMinutes() + MINUTE_STEP) % 60), "+5m")}
            </div>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setView({ y: now.getFullYear(), m: now.getMonth() });
                set(now.getFullYear(), now.getMonth(), now.getDate(), value.getHours(), value.getMinutes());
              }}
              className="min-h-11 px-2 text-sm font-bold text-[var(--primary)]"
            >
              {t.bookFlow.today}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
