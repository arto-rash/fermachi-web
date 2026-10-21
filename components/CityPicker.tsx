"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { nearestCity, searchCities, type City } from "@/lib/cities";

/** What the picker settled on: the place, and the point to pin. */
export interface CityValue {
  slug: string;
  lat: number;
  lng: number;
  /** True when the point is the device's own fix, not the town centre. */
  exact: boolean;
}

/**
 * Searchable city / district combobox with a "use my location" shortcut.
 * Also the region picker for a member and a farm (their `region` is a slug).
 * `locate={false}` drops the shortcut (a farm has its own map pin);
 * `exactNote={false}` drops the "exact point" note (only the place is kept).
 *
 * Typing matches every locale's name without accents ("gence", "Ganja",
 * "Гянджа" all find Gəncə). Locating picks the nearest place and keeps the
 * exact point, so a rental lands where the machine really is.
 */
export function CityPicker({
  cities,
  value,
  onChange,
  invalid = false,
  locate: showLocate = true,
  exactNote = true,
}: {
  cities: City[];
  value: CityValue | null;
  onChange: (v: CityValue | null) => void;
  invalid?: boolean;
  locate?: boolean;
  exactNote?: boolean;
}) {
  const { locale, t } = useLocale();
  const tc = t.cityPicker;
  const listId = useId();
  const selected = useMemo(() => cities.find((c) => c.slug === value?.slug) ?? null, [cities, value?.slug]);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => searchCities(cities, query), [cities, query]);

  // Close on a click anywhere outside the picker.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Keep the highlighted row in view while arrowing through the list.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function pick(c: City) {
    onChange({ slug: c.slug, lat: c.lat, lng: c.lng, exact: false });
    setQuery("");
    setOpen(false);
    setNote(null);
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      setNote(tc.locateFailed);
      return;
    }
    setLocating(true);
    setNote(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        const near = nearestCity(cities, latitude, longitude);
        if (!near) {
          setNote(tc.notNear);
          return;
        }
        onChange({ slug: near.slug, lat: latitude, lng: longitude, exact: true });
        setQuery("");
        setOpen(false);
      },
      () => {
        setLocating(false);
        setNote(tc.locateFailed);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      // Enter inside the wizard would otherwise submit the form.
      e.preventDefault();
      if (open && results[active]) pick(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={boxRef} className="relative space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-invalid={invalid || undefined}
            autoComplete="off"
            className={`input pr-9 ${invalid ? "!border-[var(--danger)]" : ""}`}
            placeholder={selected ? selected.name[locale] : tc.placeholder}
            value={open ? query : selected ? selected.name[locale] : ""}
            onFocus={() => {
              setOpen(true);
              setActive(0);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <svg
            className={`pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)] transition-transform ${
              open ? "rotate-180" : ""
            }`}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M5 7.5l5 5 5-5" />
          </svg>
        </div>
        {showLocate && (
          <button
            type="button"
            onClick={locate}
            disabled={locating}
            className="btn btn-outline shrink-0 disabled:opacity-60"
            title={tc.useLocation}
          >
            <span aria-hidden>📍</span>
            <span className="hidden sm:inline">{locating ? tc.locating : tc.useLocation}</span>
          </button>
        )}
      </div>

      {open && (
        <ul
          id={listId}
          ref={listRef}
          role="listbox"
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[var(--muted)]">{tc.noMatch}</li>
          ) : (
            results.map((c, i) => (
              <li
                key={c.slug}
                data-i={i}
                role="option"
                aria-selected={c.slug === value?.slug}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(c);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm ${
                  i === active ? "bg-primary/10" : ""
                } ${c.slug === value?.slug ? "font-semibold" : ""}`}
              >
                <span>{c.name[locale]}</span>
                {c.slug === value?.slug && <span className="text-[var(--primary)]">✓</span>}
              </li>
            ))
          )}
        </ul>
      )}

      {note ? (
        <p className="text-xs text-[var(--red)]">{note}</p>
      ) : exactNote && value?.exact ? (
        <p className="text-xs text-[var(--muted)]">{tc.exactPoint}</p>
      ) : null}
    </div>
  );
}
