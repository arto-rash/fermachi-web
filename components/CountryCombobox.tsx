"use client";

import { useMemo, useState } from "react";

/**
 * A searchable country picker: a text input that filters the options and writes
 * the selected ISO code into a hidden field so it submits with the form.
 */
export function CountryCombobox({
  name,
  defaultValue = "",
  countries,
  placeholder,
  disabled = false,
}: {
  name: string;
  defaultValue?: string;
  countries: { code: string; name: string }[];
  placeholder?: string;
  // Locked to a single country for now; re-enable selection by dropping this.
  disabled?: boolean;
}) {
  const [code, setCode] = useState(defaultValue.toLowerCase());
  const selectedName = useMemo(
    () => countries.find((c) => c.code === code)?.name ?? "",
    [countries, code],
  );
  const [query, setQuery] = useState(selectedName);
  const [open, setOpen] = useState(false);

  if (disabled) {
    return (
      <>
        <input type="hidden" name={name} value={code} />
        <input
          type="text"
          value={selectedName}
          disabled
          readOnly
          className="input mt-1.5 opacity-70 cursor-not-allowed"
        />
      </>
    );
  }

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? countries.filter((c) => c.name.toLowerCase().includes(q)) : countries;
    return list.slice(0, 60);
  }, [countries, query]);

  return (
    <div className="relative">
      <input type="hidden" name={name} value={code} />
      <input
        type="text"
        className="input mt-1.5"
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        // Delay so a click on an option registers before we close.
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-lg">
          {matches.map((c) => (
            <li key={c.code}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setCode(c.code);
                  setQuery(c.name);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-[var(--border-soft)] ${
                  c.code === code ? "text-[var(--primary)] font-medium" : ""
                }`}
              >
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
