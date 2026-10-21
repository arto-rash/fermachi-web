"use client";

import type { ReactNode } from "react";
import { Icon } from "./ui";

/**
 * Our checkbox: a real (visually hidden) checkbox, so forms, `name`, Space and
 * screen readers all work, drawn as a rounded box that fills green with a
 * tick. The label and hint sit beside it and the whole row is clickable.
 *
 * Controlled (`checked` + `onChange`) or uncontrolled (`defaultChecked`) like
 * a native input; `value` defaults to "1" as the forms expect.
 */
export function Checkbox({
  checked,
  defaultChecked,
  onChange,
  name,
  value = "1",
  label,
  hint,
  disabled = false,
  size = 22,
  className = "",
  ariaLabel,
  id,
}: {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  name?: string;
  value?: string;
  label?: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  size?: number;
  className?: string;
  ariaLabel?: string;
  id?: string;
}) {
  return (
    <label
      className={`group inline-flex min-h-[44px] items-start gap-3 ${label ? "w-full" : ""} ${
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
      } ${className}`}
    >
      {/* Level with the label's first line, else centred in the 44px row. */}
      <span className="relative inline-flex shrink-0" style={{ width: size, height: size, marginTop: label || hint ? 9 : (44 - size) / 2 }}>
        <input
          id={id}
          type="checkbox"
          name={name}
          value={value}
          checked={checked}
          defaultChecked={defaultChecked}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(e) => onChange?.(e.target.checked)}
          className="peer absolute inset-0 m-0 cursor-[inherit] opacity-0"
        />
        <span
          aria-hidden
          className="flex h-full w-full items-center justify-center rounded-[7px] border-[1.5px] border-[var(--border)] bg-[var(--card)] text-transparent transition-[background-color,border-color,transform] duration-150 group-hover:border-[var(--primary)] peer-checked:scale-100 peer-checked:border-[var(--primary)] peer-checked:bg-[var(--primary)] peer-checked:text-[var(--primary-foreground)] peer-focus-visible:shadow-[0_0_0_3px_var(--focus-ring)] peer-active:scale-90"
        >
          <Icon name="check" size={Math.round(size * 0.72)} />
        </span>
      </span>
      {(label || hint) && (
        <span className="min-w-0 flex-1 py-2.5">
          {label && <span className="block text-[15px] font-semibold leading-snug">{label}</span>}
          {hint && <span className="mt-0.5 block text-[13px] text-[var(--muted)]">{hint}</span>}
        </span>
      )}
    </label>
  );
}
