"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./ui";

export type SelectOption = { value: string; label: string };

/**
 * Our own dropdown (instead of the browser's): an input-shaped button and a
 * flat list under it, the current choice ticked. Arrow keys, Enter and Escape
 * work; a click outside closes it. `name` adds a hidden input for forms.
 */
export function Select({
  value,
  onChange,
  options,
  placeholder,
  name,
  ariaLabel,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  name?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function show() {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function pick(v: string) {
    onChange(v);
    setOpen(false);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      return show();
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (options[active]) pick(options[active].value);
    }
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        className="input flex w-full items-center justify-between gap-2 text-left"
      >
        <span className={`truncate ${current ? "" : "text-[var(--muted)]"}`}>{current?.label ?? placeholder}</span>
        <Icon name="chevronDown" size={18} className={`shrink-0 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-72 overflow-auto rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-1.5"
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o.value)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3.5 py-3 text-[15px] ${
                  selected ? "bg-[var(--primary-soft)] font-bold text-[var(--primary)]" : i === active ? "bg-[var(--border-soft)]" : ""
                }`}
              >
                <span className="truncate">{o.label}</span>
                {selected && <Icon name="check" size={18} className="shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
