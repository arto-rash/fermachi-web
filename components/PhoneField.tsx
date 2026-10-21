"use client";

import {
  AsYouType,
  type CountryCode,
  getCountryCallingCode,
  Metadata,
  parsePhoneNumberFromString,
} from "libphonenumber-js";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { optionClass } from "@/components/SearchSelect";
import { Icon } from "@/components/ui";
import { flagEmoji, localizedCountries } from "@/lib/countries";
import { fold, rankMatches } from "@/lib/fold";
import { POPOVER_PANEL } from "@/lib/usePopover";

function callingCode(country: CountryCode): string {
  try {
    return getCountryCallingCode(country);
  } catch {
    return "";
  }
}

// The longest national number the country allows, from libphonenumber metadata
// (AZ 9, TR 13, DE 15…). Used to cap input so the user can't over-type past a
// valid number. 15 is the E.164 national-significant-number ceiling (fallback).
const phoneMeta = new Metadata();
function maxNationalDigits(country: CountryCode): number {
  try {
    phoneMeta.selectNumberingPlan(country);
    // `possibleLengths()` isn't in the public typings but is stable at runtime.
    const lengths = (phoneMeta.numberingPlan as unknown as { possibleLengths(): number[] })?.possibleLengths?.() ?? [];
    return lengths.length ? Math.max(...lengths) : 15;
  } catch {
    return 15;
  }
}

// Group a national number as-you-type. libphonenumber's per-country AsYouType
// only formats some countries (AZ needs a trunk "0" and stays unspaced), so we
// format the full international string and strip the "+<code> " prefix — that
// gives the international grouping (e.g. AZ "103120665" → "10 312 06 65").
function formatNational(raw: string, country: CountryCode): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const cc = callingCode(country);
  const intl = new AsYouType().input(`+${cc}${digits}`);
  const prefix = `+${cc}`;
  return (intl.startsWith(prefix) ? intl.slice(prefix.length) : intl).replace(/^\s+/, "");
}

function parseInitial(value: string, fallback: CountryCode): { country: CountryCode; national: string } {
  const parsed = value ? parsePhoneNumberFromString(value.trim()) : undefined;
  if (parsed?.country) {
    return { country: parsed.country, national: formatNational(parsed.nationalNumber, parsed.country) };
  }
  return { country: fallback, national: "" };
}

/**
 * International phone input: a flag + dial-code button that opens a searchable
 * country dropdown, plus a national-number field that formats as-you-type per
 * the selected country. Emits the best-effort E.164 string via `onChangeE164`.
 */
export function PhoneField({
  label,
  value,
  onChangeE164,
  error,
  defaultCountry = "AZ",
}: {
  label: string;
  value: string;
  onChangeE164: (v: string) => void;
  error?: string;
  defaultCountry?: CountryCode;
}) {
  const t = useT();
  const { locale } = useLocale();
  // Country + national number as typed. Seeded from the incoming value.
  const init = useMemo(() => parseInitial(value, defaultCountry), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [country, setCountry] = useState<CountryCode>(init.country);
  const [national, setNational] = useState(init.national);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  // The last E.164 we handed up. Anything else arriving in `value` came from the
  // parent (a demo-login chip, a reset), so the display has to catch up.
  const lastEmitted = useRef(value);

  useEffect(() => {
    // Our own emission echoing back: re-parsing it would reformat mid-keystroke
    // and fight the caret.
    if (value === lastEmitted.current) return;
    const next = parseInitial(value, defaultCountry);
    setCountry(next.country);
    setNational(next.national);
    lastEmitted.current = value;
  }, [value, defaultCountry]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  function emit(nextNational: string, nextCountry: CountryCode) {
    const digits = nextNational.replace(/\D/g, "");
    const next = digits
      ? parsePhoneNumberFromString(digits, nextCountry)?.number ?? `+${callingCode(nextCountry)}${digits}`
      : "";
    lastEmitted.current = next;
    onChangeE164(next);
  }

  function onType(raw: string) {
    const digits = raw.replace(/\D/g, "");
    // Cap at the selected country's maximum length so the user can't keep typing
    // past a valid number (AZ stops at 9, TR at 13, etc.).
    if (digits.length > maxNationalDigits(country)) return;
    const formatted = formatNational(raw, country);
    setNational(formatted);
    emit(formatted, country);
  }

  function pickCountry(code: CountryCode) {
    setCountry(code);
    setOpen(false);
    setQuery("");
    const reformatted = formatNational(national, code);
    setNational(reformatted);
    emit(reformatted, code);
  }

  const countries = useMemo(
    () =>
      localizedCountries(locale)
        .map((c) => ({ name: c.name, code: c.code.toUpperCase() as CountryCode }))
        .filter((c) => callingCode(c.code) !== ""),
    [locale],
  );
  // Accent-free, prefix first ("turk" finds Türkiye, "99" finds +994).
  const filtered = useMemo(
    () => rankMatches(countries, fold(query.replace(/^\s*\+/, "")), (c) => [c.name, callingCode(c.code), c.code]),
    [countries, query],
  );

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function onSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[active]) pickCountry(filtered[active].code);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{label}</span>
      <div ref={wrapRef} className="relative mt-1.5 flex gap-2">
        <button
          type="button"
          onClick={() => {
            setActive(0);
            setOpen((o) => !o);
          }}
          aria-label={t.login.phoneCountry}
          aria-haspopup="listbox"
          aria-expanded={open}
          className={`flex min-h-[50px] shrink-0 items-center gap-1.5 rounded-[16px] border bg-[var(--card)] px-3.5 text-sm font-semibold ${error ? "border-[var(--danger)]" : "border-[var(--border)]"}`}
        >
          <span className="text-lg leading-none">{flagEmoji(country)}</span>
          <span>+{callingCode(country)}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--muted)]" aria-hidden>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <input
          type="tel"
          inputMode="tel"
          value={national}
          onChange={(e) => onType(e.target.value)}
          placeholder="50 123 45 67"
          className={`input flex-1 ${error ? "border-[var(--danger)]" : ""}`}
        />
        {open && (
          <div className={`absolute left-0 top-full z-30 mt-1.5 w-full p-1.5 ${POPOVER_PANEL}`}>
            <div className="relative mb-1.5">
              <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onSearchKey}
                placeholder={t.login.phoneSearch}
                className="input w-full pl-11"
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
              />
            </div>
            <ul ref={listRef} id={listId} role="listbox" className="max-h-60 overflow-auto">
              {filtered.length === 0 && <li className="px-3.5 py-3 text-[15px] text-[var(--muted)]">{t.common.noMatch}</li>}
              {filtered.map((c, i) => {
                const selected = c.code === country;
                return (
                  <li
                    key={c.code}
                    data-i={i}
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickCountry(c.code);
                    }}
                    className={optionClass(selected, i === active)}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="text-lg leading-none">{flagEmoji(c.code)}</span>
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-[13px] font-medium text-[var(--muted)]">+{callingCode(c.code)}</span>
                      {selected && <Icon name="check" size={18} />}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
      {error && <span className="mt-1 block text-xs text-[var(--danger)]">{error}</span>}
    </label>
  );
}
