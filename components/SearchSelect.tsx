"use client";

import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/components/LocaleProvider";
import { rankMatches } from "@/lib/fold";
import { POPOVER_PANEL, usePopover } from "@/lib/usePopover";
import { Icon } from "./ui";

export type SearchOption = {
  value: string;
  label: string;
  /** Muted text on the right (a code, a count). */
  hint?: string;
  /** Section header shown above the option while nothing is typed. */
  group?: string;
  /** Extra words the search matches (other languages, a slug). */
  keywords?: string[];
};

/** One row of a popover list; shared with the pickers that keep their own trigger (PhoneField). */
export function optionClass(selected: boolean, active: boolean): string {
  return `flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3.5 py-2.5 text-[15px] ${
    selected ? "bg-[var(--primary-soft)] font-bold text-[var(--primary)]" : active ? "bg-[var(--border-soft)]" : ""
  }`;
}

/**
 * Our select: an input that opens a list on click or focus and narrows it as
 * you type (accents don't matter: "gence" finds Gəncə). Closed, it shows the
 * current choice. Arrow keys, Enter, Escape and Tab work; the list floats
 * over dialogs and sheets. `name` adds a hidden input for forms.
 */
export function SearchSelect({
  value,
  onChange,
  options,
  placeholder,
  name,
  ariaLabel,
  invalid = false,
  disabled = false,
  emptyText,
  leading,
  footer,
  filter,
  className = "",
  id,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SearchOption[];
  placeholder?: string;
  name?: string;
  ariaLabel?: string;
  invalid?: boolean;
  disabled?: boolean;
  emptyText?: string;
  /** An icon inside the field, on the left. */
  leading?: ReactNode;
  /** An extra row under the list (e.g. "use my location"). */
  footer?: ReactNode;
  /** Custom ranking for the query; defaults to prefix-then-contains on label, hint and keywords. */
  filter?: (options: SearchOption[], query: string) => SearchOption[];
  className?: string;
  id?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const current = options.find((o) => o.value === value);
  const { anchorRef, popRef, style } = usePopover<HTMLDivElement>({ open, onClose: () => close() });

  const results = useMemo(
    () => (filter ? filter(options, query) : rankMatches(options, query, (o) => [o.label, o.hint, ...(o.keywords ?? [])])),
    [options, query, filter],
  );

  // Keep the highlighted row in view while arrowing through the list.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function show() {
    if (disabled) return;
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setQuery("");
  }

  function pick(o: SearchOption) {
    onChange(o.value);
    close();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) return show();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      // Inside a form or wizard Enter would otherwise submit it.
      e.preventDefault();
      if (!open) return show();
      if (results[active]) pick(results[active]);
    } else if (e.key === "Tab") {
      close();
    }
  }

  const listbox = (
    <div ref={popRef} style={style} className={`${POPOVER_PANEL} p-1.5`}>
      <ul ref={listRef} id={listId} role="listbox" className="max-h-72 overflow-auto">
        {results.length === 0 ? (
          <li className="px-3.5 py-3 text-[15px] text-[var(--muted)]">{emptyText ?? t.common.noMatch}</li>
        ) : (
          results.map((o, i) => {
            const selected = o.value === value;
            const header = !query && o.group && o.group !== results[i - 1]?.group;
            return (
              <li key={o.value} role="presentation">
                {header && (
                  <div className="px-3.5 pb-1 pt-2.5 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">{o.group}</div>
                )}
                <div
                  id={`${listId}-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(o);
                  }}
                  className={optionClass(selected, i === active)}
                >
                  <span className="truncate">{o.label}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {o.hint && <span className="text-[13px] font-medium text-[var(--muted)]">{o.hint}</span>}
                    {selected && <Icon name="check" size={18} />}
                  </span>
                </div>
              </li>
            );
          })
        )}
      </ul>
      {footer && <div className="mt-1 border-t border-[var(--border-soft)] pt-1">{footer}</div>}
    </div>
  );

  return (
    <div ref={anchorRef} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value} />}
      {leading && (
        <span className="pointer-events-none absolute left-3.5 top-1/2 flex -translate-y-1/2 text-[var(--muted)]">{leading}</span>
      )}
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        disabled={disabled}
        className={`input pr-10 ${leading ? "pl-11" : ""} ${invalid ? "!border-[var(--danger)]" : ""} ${
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer focus:cursor-text"
        }`}
        // Open: what you type, the current choice as the hint. Closed: the choice.
        placeholder={open && current ? current.label : placeholder}
        value={open ? query : (current?.label ?? "")}
        onFocus={show}
        onClick={() => !open && show()}
        onBlur={(e) => {
          if (!popRef.current?.contains(e.relatedTarget as Node)) close();
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          if (!open) setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      <Icon
        name="chevronDown"
        size={18}
        className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`}
      />
      {open && typeof document !== "undefined" && createPortal(listbox, document.body)}
    </div>
  );
}
