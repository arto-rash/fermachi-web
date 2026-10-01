"use client";

import {
  AsYouType,
  type CountryCode,
  getCountryCallingCode,
  Metadata,
  parsePhoneNumberFromString,
} from "libphonenumber-js";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { flagEmoji, localizedCountries } from "@/lib/countries";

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

/** Lowercase + strip diacritics, so "turkiye" matches "Türkiye". */
function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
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
  const wrapRef = useRef<HTMLDivElement>(null);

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
  const filtered = useMemo(() => {
    // Diacritic-insensitive so "turk" also matches "Türkiye".
    const q = fold(query.trim().replace(/^\+/, ""));
    if (!q) return countries;
    return countries.filter((c) => fold(c.name).includes(q) || callingCode(c.code).includes(q));
  }, [countries, query]);

  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{label}</span>
      <div ref={wrapRef} className="relative mt-1.5 flex gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={t.login.phoneCountry}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg border bg-[var(--card)] px-3 text-sm font-semibold ${error ? "border-[var(--danger)]" : "border-[var(--border)]"}`}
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
          <div className="absolute left-0 top-full z-30 mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-lg">
            <div className="p-2">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.login.phoneSearch}
                className="input w-full"
              />
            </div>
            <ul className="max-h-60 overflow-auto pb-1">
              {filtered.map((c) => (
                <li key={c.code}>
                  <button
                    type="button"
                    onClick={() => pickCountry(c.code)}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-[var(--border-soft)] ${c.code === country ? "font-medium text-[var(--primary)]" : ""}`}
                  >
                    <span className="text-lg leading-none">{flagEmoji(c.code)}</span>
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="text-[var(--muted)]">+{callingCode(c.code)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {error && <span className="mt-1 block text-xs text-[var(--danger)]">{error}</span>}
    </label>
  );
}
