"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "@/components/LocaleProvider";
import { shortRange } from "@/lib/tractor";
import { POPOVER_PANEL, usePopover } from "@/lib/usePopover";
import { DateTrigger } from "./DatePicker";
import { dateOnly, MonthGrid, parseYmd, toYmd, type Ym } from "./MonthGrid";

const DAY = 86_400_000;
const daysBetween = (a: Date, b: Date) => Math.round((dateOnly(b).getTime() - dateOnly(a).getTime()) / DAY);

/**
 * One field for a from–to range ("21–27 Okt"): tap the first day, then the
 * last. `maxSpanDays` greys out the days a range can't reach from the first
 * one. Closing after only the first tap keeps a one-day range. Values are
 * "YYYY-MM-DD"; `nameFrom`/`nameTo` add hidden inputs for forms.
 */
export function DateRangeField({
  from,
  to,
  onChange,
  min,
  max,
  maxSpanDays,
  placeholder,
  nameFrom,
  nameTo,
  invalid,
  ariaLabel,
}: {
  from: string | null;
  to: string | null;
  onChange: (range: { from: string; to: string }) => void;
  min?: string | null;
  max?: string | null;
  maxSpanDays?: number;
  placeholder?: string;
  nameFrom?: string;
  nameTo?: string;
  invalid?: boolean;
  ariaLabel?: string;
}) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  // While picking: the first tap, waiting for the second.
  const [draft, setDraft] = useState<Date | null>(null);
  const [hover, setHover] = useState<Date | null>(null);
  const anchor = from ? parseYmd(from) : min ? parseYmd(min) : new Date();
  const [month, setMonth] = useState<Ym>({ y: anchor.getFullYear(), m: anchor.getMonth() });
  const lo = min ? parseYmd(min) : null;
  const hi = max ? parseYmd(max) : null;

  function close() {
    // Only the first day picked: a one-day range.
    if (draft) onChange({ from: toYmd(draft), to: toYmd(draft) });
    setDraft(null);
    setHover(null);
    setOpen(false);
  }
  const { anchorRef, popRef, style } = usePopover<HTMLDivElement>({ open, onClose: close, width: 320 });

  function toggle() {
    if (open) return close();
    setMonth({ y: anchor.getFullYear(), m: anchor.getMonth() });
    setDraft(null);
    setOpen(true);
  }

  function pick(d: Date) {
    if (!draft || d < draft) {
      setDraft(d);
      return;
    }
    onChange({ from: toYmd(draft), to: toYmd(d) });
    setDraft(null);
    setHover(null);
    setOpen(false);
  }

  // The range on show: the draft (to the hovered day), else the value.
  const a = draft ?? (from ? parseYmd(from) : null);
  const b = draft ? (hover && hover >= draft ? hover : null) : to ? parseYmd(to) : null;

  function dayState(d: Date) {
    const day = dateOnly(d);
    let disabled = (lo != null && day < lo) || (hi != null && day > hi);
    if (draft && maxSpanDays && daysBetween(draft, day) >= maxSpanDays) disabled = true;
    const isA = a != null && day.getTime() === a.getTime();
    const isB = b != null && day.getTime() === b.getTime();
    const between = a != null && b != null && day > a && day < b;
    const span = a != null && b != null && b > a;
    return {
      disabled,
      selected: isA || isB,
      inRange: between,
      edge: span ? (isA ? ("start" as const) : isB ? ("end" as const) : undefined) : undefined,
    };
  }

  return (
    <div ref={anchorRef}>
      {nameFrom && <input type="hidden" name={nameFrom} value={from ?? ""} />}
      {nameTo && <input type="hidden" name={nameTo} value={to ?? ""} />}
      <DateTrigger
        label={from ? shortRange(from, to ?? from, locale) : null}
        placeholder={placeholder ?? t.common.pickDate}
        open={open}
        invalid={invalid}
        onClick={toggle}
        ariaLabel={ariaLabel}
      />
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div ref={popRef} role="dialog" style={style} className={`${POPOVER_PANEL} p-3`}>
            <p className="mb-1 px-1 text-[13px] font-semibold text-[var(--muted)]">{draft ? t.common.pickEnd : t.common.pickStart}</p>
            <MonthGrid month={month} onMonth={setMonth} min={lo} max={hi} dayState={dayState} onPick={pick} onHover={setHover} />
          </div>,
          document.body,
        )}
    </div>
  );
}
