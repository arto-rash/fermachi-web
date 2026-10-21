"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "@/components/LocaleProvider";
import { dayMonth } from "@/lib/tractor";
import { POPOVER_PANEL, usePopover } from "@/lib/usePopover";
import { dateOnly, MonthGrid, parseYmd, sameDay, toYmd, type Ym } from "./MonthGrid";
import { Icon } from "./ui";

/** "21 Okt 2026" for a "YYYY-MM-DD" day. */
export function fmtDay(v: string, locale: Parameters<typeof dayMonth>[1]): string {
  return `${dayMonth(v, locale)} ${v.slice(0, 4)}`;
}

/** The field every calendar opens from: input-shaped, a calendar icon, the chosen day. */
export function DateTrigger({
  label,
  placeholder,
  open,
  invalid,
  disabled,
  onClick,
  ariaLabel,
}: {
  label: string | null;
  placeholder: string;
  open: boolean;
  invalid?: boolean;
  disabled?: boolean;
  onClick: () => void;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={ariaLabel}
      className={`input flex items-center gap-2.5 text-left ${open ? "!border-[var(--primary)]" : ""} ${
        invalid ? "!border-[var(--danger)]" : ""
      } disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <Icon name="calendar" size={18} className="shrink-0 text-[var(--primary)]" />
      <span className={`min-w-0 flex-1 truncate ${label ? "font-semibold" : "text-[var(--muted-soft)]"}`}>{label ?? placeholder}</span>
      <Icon name="chevronDown" size={18} className={`shrink-0 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
  );
}

/**
 * Our date field (instead of `<input type="date">`): tap, pick a day in the
 * calendar, done. `min`/`max` grey out the days outside; `name` adds a hidden
 * input for forms. Values are "YYYY-MM-DD".
 */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  placeholder,
  name,
  invalid,
  disabled,
  ariaLabel,
}: {
  value: string | null;
  onChange: (value: string) => void;
  min?: string | null;
  max?: string | null;
  placeholder?: string;
  name?: string;
  invalid?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const start = value ? parseYmd(value) : min ? parseYmd(min) : new Date();
  const [month, setMonth] = useState<Ym>({ y: start.getFullYear(), m: start.getMonth() });
  const { anchorRef, popRef, style } = usePopover<HTMLDivElement>({ open, onClose: () => setOpen(false), width: 320 });
  const lo = min ? parseYmd(min) : null;
  const hi = max ? parseYmd(max) : null;
  const selected = value ? parseYmd(value) : null;

  function toggle() {
    if (!open) setMonth({ y: start.getFullYear(), m: start.getMonth() });
    setOpen((o) => !o);
  }

  const outside = (d: Date) => (lo != null && dateOnly(d) < lo) || (hi != null && dateOnly(d) > hi);
  const today = dateOnly(new Date());

  return (
    <div ref={anchorRef}>
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <DateTrigger
        label={value ? fmtDay(value, locale) : null}
        placeholder={placeholder ?? t.common.pickDate}
        open={open}
        invalid={invalid}
        disabled={disabled}
        onClick={toggle}
        ariaLabel={ariaLabel}
      />
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div ref={popRef} role="dialog" style={style} className={`${POPOVER_PANEL} p-3`}>
            <MonthGrid
              month={month}
              onMonth={setMonth}
              min={lo}
              max={hi}
              dayState={(d) => ({ disabled: outside(d), selected: selected != null && sameDay(d, selected) })}
              onPick={(d) => {
                onChange(toYmd(d));
                setOpen(false);
              }}
            />
            {!outside(today) && (
              <div className="mt-2 flex justify-start border-t border-[var(--border-soft)] pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onChange(toYmd(today));
                    setOpen(false);
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  {t.common.today}
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
