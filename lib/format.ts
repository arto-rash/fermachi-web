import { DEFAULT_LOCALE, INTL_TAG, type Locale } from "./i18n";

export const DEFAULT_CURRENCY = "AZN";

function tag(locale?: Locale): string {
  return INTL_TAG[locale ?? DEFAULT_LOCALE];
}

export function fmtMoney(
  amount: number | null | undefined,
  currency: string | null | undefined = DEFAULT_CURRENCY,
  // locale kept for signature compatibility; formatting is deterministic so SSR
  // (Node) and the browser never disagree (no Intl currency-symbol resolution,
  // which differs between Node's ICU and browsers — e.g. "AZN 2" vs "2 ₼").
  _locale?: Locale,
): string {
  if (amount === null || amount === undefined) return "—";
  const ccy = ((currency ?? DEFAULT_CURRENCY) || DEFAULT_CURRENCY).toUpperCase();
  const sym = ccy === "AZN" ? "₼" : ccy;
  // Round to a whole unit and group thousands with a space ("1 200 ₼").
  const num = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${num} ${sym}`;
}

export function fmtCompactMoney(
  amount: number,
  currency: string | null | undefined = DEFAULT_CURRENCY,
  locale?: Locale,
): string {
  const ccy = ((currency ?? DEFAULT_CURRENCY) || DEFAULT_CURRENCY).toUpperCase();
  const sym = ccy === "AZN" ? "₼" : ccy;
  const sep = (locale ?? DEFAULT_LOCALE) === "az" ? " " : "";
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M${sep}${sym}`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}K${sep}${sym}`;
  return `${amount}${sep}${sym}`;
}

export function fmtDate(iso: string | null | undefined, locale?: Locale): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(tag(locale), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function fmtDateTime(iso: string | null | undefined, locale?: Locale): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(tag(locale), {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtTime(iso: string | null | undefined, locale?: Locale): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString(tag(locale), {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Localized duration units + wrappers per locale:
// az "21 saat əvvəl" · en "21h ago" · ru "21 ч назад".
const RELATIVE_UNITS: Record<Locale, { sep: string; m: string; h: string; d: string }> = {
  az: { sep: " ", m: "dəq", h: "saat", d: "gün" },
  en: { sep: "", m: "m", h: "h", d: "d" },
  ru: { sep: " ", m: "мин", h: "ч", d: "дн" },
};
const RELATIVE_WRAP: Record<Locale, { past: (s: string) => string; future: (s: string) => string }> = {
  az: { past: (s) => `${s} əvvəl`, future: (s) => `${s} sonra` },
  en: { past: (s) => `${s} ago`, future: (s) => `in ${s}` },
  ru: { past: (s) => `${s} назад`, future: (s) => `через ${s}` },
};

export function relative(iso: string | null | undefined, locale?: Locale): string {
  if (!iso) return "—";
  const diffMs = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diffMs);
  const mins = Math.round(abs / 60_000);
  const hrs = Math.round(abs / 3_600_000);
  const days = Math.round(abs / 86_400_000);
  const past = diffMs < 0;
  const loc = locale ?? DEFAULT_LOCALE;
  const u = RELATIVE_UNITS[loc] ?? RELATIVE_UNITS.az;
  const w = RELATIVE_WRAP[loc] ?? RELATIVE_WRAP.az;
  const fmt = (n: number, unit: string) => {
    const s = `${n}${u.sep}${unit}`;
    return past ? w.past(s) : w.future(s);
  };
  if (mins < 60) return fmt(mins, u.m);
  if (hrs < 24) return fmt(hrs, u.h);
  return fmt(days, u.d);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function titleCase(s: string): string {
  return s.replace(/(^|[-_\s])(\w)/g, (_, sep, ch) => (sep ? " " : "") + ch.toUpperCase());
}
