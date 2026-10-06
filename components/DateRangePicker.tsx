"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Chevron } from "@/components/ui";
// Intl's `az` data is incomplete in browsers ("2026 M07"); the repo's tables
// render months and weekdays correctly in every locale.
import { fmtMonthYear, weekdayLabels, MONTHS_SHORT_TABLE } from "@/lib/format";

/** Local Y-m-d (never toISOString — that shifts the day across timezones). */
function ymd(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

/** Monday-first weekday index (AZ/RU/EU convention). */
function mondayIndex(d: Date) {
  return (d.getDay() + 6) % 7;
}

/**
 * Two-click range picker: first click sets the start, second the end (clicking
 * an earlier day than the start restarts the selection). Presets cover the
 * ranges nobody wants to hunt for on a grid. Applying pushes ?from&to.
 */
export function DateRangePicker({ from, to }: { from?: string; to?: string }) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const s = t.admin.stats;

  const [open, setOpen] = useState(false);
  const [start, setStart] = useState<string | undefined>(from);
  const [end, setEnd] = useState<string | undefined>(to);
  const [month, setMonth] = useState(() => startOfMonth(from ? new Date(`${from}T00:00:00`) : new Date()));
  const boxRef = useRef<HTMLDivElement>(null);

  // Close on outside click + ESC.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const today = new Date();
  const todayStr = ymd(today);

  function pick(day: string) {
    if (!start || (start && end)) {
      setStart(day);
      setEnd(undefined);
    } else if (day < start) {
      setStart(day); // clicked before the start: restart the range there
    } else {
      setEnd(day);
    }
  }

  function apply(a?: string, b?: string) {
    const f = a ?? start;
    const e = b ?? end ?? f;
    if (!f) return;
    const sp = new URLSearchParams(window.location.search);
    sp.set("from", f);
    sp.set("to", e!);
    sp.delete("date");
    sp.delete("page");
    setOpen(false);
    router.push(`${window.location.pathname}?${sp.toString()}`);
  }

  function preset(days: number) {
    const e = new Date();
    const st = new Date();
    st.setDate(st.getDate() - (days - 1));
    apply(ymd(st), ymd(e));
  }

  // Leading blanks + the month's days, as a Monday-first grid.
  const first = startOfMonth(month);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = Array(mondayIndex(first)).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(ymd(new Date(month.getFullYear(), month.getMonth(), d)));

  const dayMonth = (ymdStr: string, withYear = false) => {
    const d = new Date(`${ymdStr}T00:00:00`);
    const m = MONTHS_SHORT_TABLE[locale][d.getMonth()];
    return `${d.getDate()} ${m}${withYear ? ` ${d.getFullYear()}` : ""}`;
  };
  const label = from && to ? `${dayMonth(from)} – ${dayMonth(to, true)}` : s.customRange;

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
          from && to ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "border text-[var(--muted)] hover:bg-[var(--background)]"
        }`}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
        </svg>
        {label}
      </button>

      {open && (
        // Right-anchored: the trigger sits at the end of the control row, so a
        // left-anchored panel would hang off the viewport.
        <div className="absolute right-0 z-30 mt-2 w-[300px] rounded-xl border bg-[var(--card)] p-3 shadow-lg">
          {/* Presets first: nobody wants to fight a grid for "last 30 days". */}
          <div className="flex flex-wrap gap-1.5 pb-3 mb-3 border-b">
            {(
              [
                [7, s.w7],
                [30, s.w30],
                [90, s.w90],
              ] as const
            ).map(([d, lbl]) => (
              <button
                key={d}
                type="button"
                onClick={() => preset(d)}
                className="rounded-lg border px-2.5 py-1 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--background)]"
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              aria-label={s.prev}
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              className="w-7 h-7 rounded-md hover:bg-[var(--background)] flex items-center justify-center"
            >
              <Chevron dir="left" size={14} />
            </button>
            <span className="text-sm font-bold">{fmtMonthYear(month, locale)}</span>
            <button
              type="button"
              aria-label={s.next}
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              className="w-7 h-7 rounded-md hover:bg-[var(--background)] flex items-center justify-center"
            >
              <Chevron dir="right" size={14} />
            </button>
          </div>

          {/* Monday-first weekday labels, from the repo's locale tables. */}
          <div className="grid grid-cols-7 gap-0.5 mb-1">
            {weekdayLabels(locale).map((w, i) => (
              <span key={i} className="text-center text-[10px] font-semibold text-[var(--muted)]">
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((day, i) => {
              if (!day) return <span key={`b${i}`} />;
              const inRange = !!(start && end && day > start && day < end);
              const edge = day === start || day === end;
              const future = day > todayStr;
              return (
                <button
                  key={day}
                  type="button"
                  disabled={future}
                  onClick={() => pick(day)}
                  className={`h-8 rounded-md text-xs tabular-nums transition-colors ${
                    edge
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)] font-bold"
                      : inRange
                        ? "bg-[var(--primary-soft)] text-[var(--foreground)]"
                        : future
                          ? "text-[var(--border)] cursor-not-allowed"
                          : "hover:bg-[var(--background)]"
                  }`}
                >
                  {Number(day.slice(8))}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
            <span className="text-xs text-[var(--muted)]">{start ? `${start}${end ? ` – ${end}` : " …"}` : s.pickStart}</span>
            <button
              type="button"
              disabled={!start}
              onClick={() => apply()}
              className="btn btn-primary btn-sm disabled:opacity-50"
            >
              {s.apply}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
