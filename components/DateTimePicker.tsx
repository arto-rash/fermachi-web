"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useT } from "@/components/LocaleProvider";
import { fmtWeekdayDayMonth } from "@/lib/format";
import { POPOVER_PANEL, usePopover } from "@/lib/usePopover";
import { dateOnly, MonthGrid, sameDay } from "./MonthGrid";

const pad = (n: number) => String(n).padStart(2, "0");

/** Parse a `datetime-local` string ("YYYY-MM-DDTHH:mm") into a local Date. */
function parseLocal(v: string): Date {
  const [date, time] = v.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = (time ?? "08:00").split(":").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}
/** Serialise a Date back to a `datetime-local` value (local time, no tz). */
function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const MINUTE_STEP = 5;
const QUICK_HOURS = [8, 10, 12, 14, 16];
const POPOVER_WIDTH = 320;

/**
 * Tap-to-open date + time picker. Drop-in replacement for a
 * `<input type="datetime-local">`: same `value`/`onChange` string contract.
 *
 * The popover is rendered in a portal with fixed positioning so it is never
 * clipped by the app shell's `overflow-hidden` scroll container (a plain
 * absolutely-positioned popover gets cut off and appears not to open at all).
 */
export function DateTimePicker({
  value,
  onChange,
  minDate,
}: {
  value: string;
  onChange: (next: string) => void;
  minDate?: Date;
}) {
  const t = useT();
  const { locale } = useLocale();
  const min = useMemo(() => dateOnly(minDate ?? new Date()), [minDate]);

  const selected = useMemo(() => parseLocal(value), [value]);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: selected.getFullYear(), m: selected.getMonth() });
  const { anchorRef, popRef, style } = usePopover<HTMLButtonElement>({
    open,
    onClose: () => setOpen(false),
    width: POPOVER_WIDTH,
    estHeight: 430,
  });

  const triggerLabel = `${fmtWeekdayDayMonth(selected, locale)} · ${pad(selected.getHours())}:${pad(selected.getMinutes())}`;

  function commit(next: Date) {
    onChange(toLocalInput(next));
  }
  function pickDay(d: Date) {
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), selected.getHours(), selected.getMinutes());
    if (dateOnly(next) < min) return;
    commit(next);
  }
  function setTime(h: number, mnt: number) {
    commit(new Date(selected.getFullYear(), selected.getMonth(), selected.getDate(), h, mnt));
  }
  const stepHour = (d: number) => setTime((selected.getHours() + d + 24) % 24, selected.getMinutes());
  const stepMinute = (d: number) =>
    setTime(selected.getHours(), (selected.getMinutes() + d * MINUTE_STEP + 60) % 60);

  function goToday() {
    const now = new Date();
    setView({ y: now.getFullYear(), m: now.getMonth() });
    commit(new Date(now.getFullYear(), now.getMonth(), now.getDate(), selected.getHours(), selected.getMinutes()));
  }

  const navBtn =
    "w-8 h-8 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--primary)] hover:bg-[var(--border-soft)]";

  const popover = (
    <div ref={popRef} role="dialog" style={style} className={`${POPOVER_PANEL} p-3`}>
      <MonthGrid
        month={view}
        onMonth={setView}
        min={min}
        dayState={(d) => ({ disabled: dateOnly(d) < min, selected: sameDay(d, selected) })}
        onPick={pickDay}
      />

      {/* Time */}
      <div className="mt-3 pt-3 border-t border-[var(--border)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] uppercase tracking-wide text-[var(--muted)] font-medium">{t.common.time}</span>
          <span className="text-2xl font-medium tabular-nums tracking-wide">
            {pad(selected.getHours())}:{pad(selected.getMinutes())}
          </span>
        </div>
        <div className="flex gap-1.5">
          {QUICK_HOURS.map((h) => {
            const active = selected.getHours() === h && selected.getMinutes() === 0;
            return (
              <button
                key={h}
                type="button"
                onClick={() => setTime(h, 0)}
                className={`flex-1 text-center py-2 rounded-lg text-[13px] transition-colors ${
                  active
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)] font-medium"
                    : "border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--border-soft)]"
                }`}
              >
                {pad(h)}:00
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-center gap-2 mt-3">
          <button type="button" className={navBtn} onClick={() => stepHour(-1)} aria-label="−">−</button>
          <span className="w-9 text-center text-base font-medium tabular-nums">{pad(selected.getHours())}</span>
          <button type="button" className={navBtn} onClick={() => stepHour(1)} aria-label="+">+</button>
          <span className="mx-1 text-lg font-medium">:</span>
          <button type="button" className={navBtn} onClick={() => stepMinute(-1)} aria-label="−">−</button>
          <span className="w-9 text-center text-base font-medium tabular-nums">{pad(selected.getMinutes())}</span>
          <button type="button" className={navBtn} onClick={() => stepMinute(1)} aria-label="+">+</button>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={goToday} className="text-[13px] text-[var(--primary)] font-medium px-2 py-1 rounded-lg hover:bg-[var(--border-soft)]">
          {t.common.today}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-primary btn-sm">
          {t.common.confirm}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        onClick={() => {
          // Opening shows the selected day's month.
          if (!open) setView({ y: selected.getFullYear(), m: selected.getMonth() });
          setOpen((o) => !o);
        }}
        className="input mt-1.5 flex items-center justify-between text-left"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 min-w-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span className="truncate font-medium" suppressHydrationWarning>
            {triggerLabel}
          </span>
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && typeof document !== "undefined" && createPortal(popover, document.body)}
    </>
  );
}
