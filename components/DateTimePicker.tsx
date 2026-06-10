"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useT } from "@/components/LocaleProvider";
import { INTL_TAG } from "@/lib/i18n";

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
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const dateOnly = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const MINUTE_STEP = 5;
const QUICK_HOURS = [8, 10, 12, 14, 16];
const POPOVER_WIDTH = 320;
const POPOVER_EST_HEIGHT = 430;
/** A Monday, used to derive locale-aware weekday short names (week starts Mon). */
const MONDAY_REF = new Date(2024, 0, 1);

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
  const tag = INTL_TAG[locale];
  const min = useMemo(() => dateOnly(minDate ?? new Date()), [minDate]);

  const selected = useMemo(() => parseLocal(value), [value]);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: selected.getFullYear(), m: selected.getMonth() });
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  // Position the fixed popover from the trigger's rect, flipping above if there
  // isn't room below. Recomputed on scroll/resize while open.
  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const m = 8;
    const left = Math.max(m, Math.min(r.left, window.innerWidth - POPOVER_WIDTH - m));
    const popH = popRef.current?.offsetHeight ?? POPOVER_EST_HEIGHT;
    let top = r.bottom + m;
    if (top + popH > window.innerHeight - m) {
      const above = r.top - m - popH;
      top = above > m ? above : Math.max(m, window.innerHeight - popH - m);
    }
    setCoords({ top, left });
  }, []);

  // Re-sync the visible month to the selection whenever the popover opens.
  useEffect(() => {
    if (open) setView({ y: selected.getFullYear(), m: selected.getMonth() });
  }, [open, selected]);

  // Position + close on outside click / Escape / scroll / resize.
  useEffect(() => {
    if (!open) return;
    place();
    const onScroll = () => place();
    const onDown = (e: MouseEvent) => {
      const tgt = e.target as Node;
      if (triggerRef.current?.contains(tgt) || popRef.current?.contains(tgt)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, place]);

  const weekdays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) =>
        new Date(MONDAY_REF.getFullYear(), MONDAY_REF.getMonth(), MONDAY_REF.getDate() + i).toLocaleDateString(tag, {
          weekday: "short",
        }),
      ),
    [tag],
  );
  const monthTitle = new Date(view.y, view.m, 1).toLocaleDateString(tag, { month: "long", year: "numeric" });

  // Calendar grid: leading blanks (Mon-first) + the month's days.
  const firstWeekday = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const triggerLabel = `${selected.toLocaleDateString(tag, {
    weekday: "short",
    day: "numeric",
    month: "short",
  })} · ${pad(selected.getHours())}:${pad(selected.getMinutes())}`;

  function commit(next: Date) {
    onChange(toLocalInput(next));
  }
  function pickDay(day: number) {
    const next = new Date(view.y, view.m, day, selected.getHours(), selected.getMinutes());
    if (dateOnly(next) < min) return;
    commit(next);
  }
  function stepMonth(delta: number) {
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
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
    "w-8 h-8 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--primary)] hover:bg-[#eef1ea]";

  const popover = (
    <div
      ref={popRef}
      role="dialog"
      className="animate-pop fixed z-[100] rounded-2xl border border-[var(--border)] bg-white p-3"
      style={{
        top: coords?.top ?? -9999,
        left: coords?.left ?? -9999,
        width: POPOVER_WIDTH,
        maxWidth: "calc(100vw - 16px)",
        boxShadow: "0 12px 32px rgba(15,26,20,0.18)",
        visibility: coords ? "visible" : "hidden",
      }}
    >
      {/* Calendar */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium capitalize">{monthTitle}</span>
        <span className="flex gap-1.5">
          <button type="button" className={navBtn} onClick={() => stepMonth(-1)} aria-label="‹">‹</button>
          <button type="button" className={navBtn} onClick={() => stepMonth(1)} aria-label="›">›</button>
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-1">
        {weekdays.map((w, i) => (
          <span key={i} className="text-center text-[11px] text-[var(--muted)] py-0.5">
            {w}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day == null) return <span key={i} />;
          const d = new Date(view.y, view.m, day);
          const disabled = dateOnly(d) < min;
          const isSel = sameDay(d, selected);
          const isToday = sameDay(d, new Date());
          return (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => pickDay(day)}
              className={`h-9 rounded-lg text-sm flex items-center justify-center transition-colors ${
                isSel
                  ? "bg-[var(--primary)] text-white font-medium"
                  : disabled
                    ? "text-[#c4c9bd] cursor-not-allowed"
                    : isToday
                      ? "border border-[var(--primary)] text-[var(--primary)] font-medium hover:bg-[#eef1ea]"
                      : "text-[var(--foreground)] hover:bg-[#eef1ea]"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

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
                    ? "bg-[var(--primary)] text-white font-medium"
                    : "border border-[var(--border)] text-[var(--foreground)] hover:bg-[#eef1ea]"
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
        <button type="button" onClick={goToday} className="text-[13px] text-[var(--primary)] font-medium px-2 py-1 rounded-lg hover:bg-[#eef1ea]">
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
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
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
