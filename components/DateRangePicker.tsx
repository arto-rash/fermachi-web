"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useLocale, useT } from "@/components/LocaleProvider";
import { MonthGrid, type Ym } from "@/components/MonthGrid";
// Intl's `az` data is incomplete in browsers ("2026 M07"); the repo's tables
// render months correctly in every locale.
import { MONTHS_SHORT_TABLE } from "@/lib/format";
import { POPOVER_PANEL, usePopover } from "@/lib/usePopover";

/** Local Y-m-d (never toISOString — that shifts the day across timezones). */
function ymd(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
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
  const [month, setMonth] = useState<Ym>(() => {
    const d = from ? new Date(`${from}T00:00:00`) : new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const { anchorRef, popRef, style } = usePopover<HTMLDivElement>({ open, onClose: () => setOpen(false), width: 320 });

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

  const dayMonth = (ymdStr: string, withYear = false) => {
    const d = new Date(`${ymdStr}T00:00:00`);
    const m = MONTHS_SHORT_TABLE[locale][d.getMonth()];
    return `${d.getDate()} ${m}${withYear ? ` ${d.getFullYear()}` : ""}`;
  };
  const label = from && to ? `${dayMonth(from)} – ${dayMonth(to, true)}` : s.customRange;

  return (
    <div className="relative" ref={anchorRef}>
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

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div ref={popRef} role="dialog" style={style} className={`${POPOVER_PANEL} p-3`}>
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

            <MonthGrid
              month={month}
              onMonth={setMonth}
              max={today}
              onPick={(d) => pick(ymd(d))}
              dayState={(d) => {
                const day = ymd(d);
                const span = !!(start && end && end > start);
                return {
                  disabled: day > todayStr,
                  selected: day === start || day === end,
                  inRange: !!(start && end && day > start && day < end),
                  edge: span ? (day === start ? "start" : day === end ? "end" : undefined) : undefined,
                };
              }}
            />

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
          </div>,
          document.body,
        )}
    </div>
  );
}
