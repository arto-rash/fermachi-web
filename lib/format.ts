import { DEFAULT_LOCALE, type Locale } from "./i18n";

export const DEFAULT_CURRENCY = "AZN";

export function fmtMoney(
  amount: number | null | undefined,
  currency: string | null | undefined = DEFAULT_CURRENCY,
  // locale kept for signature compatibility; formatting is deterministic so SSR
  // (Node) and the browser never disagree (no Intl currency-symbol resolution,
  // which differs between Node's ICU and browsers – e.g. "AZN 2" vs "2 ₼").
  _locale?: Locale,
): string {
  if (amount === null || amount === undefined) return "–";
  const ccy = ((currency ?? DEFAULT_CURRENCY) || DEFAULT_CURRENCY).toUpperCase();
  const sym = ccy === "AZN" ? "₼" : ccy;
  return `${fmtAmount(amount)} ${sym}`;
}

/**
 * A money amount without the sign, the Azerbaijani way and the same in the
 * app: whole units unless there are cents, a comma before them and a space
 * between thousands ("837,5", "1 200").
 */
export function fmtAmount(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === "") return "–";
  const rounded = Math.round(Number(amount) * 100) / 100;
  const [int, frac] = (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, "")).split(".");
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (frac ? `,${frac}` : "");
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

// Deterministic month names – the runtime's Intl `az` data is incomplete
// (renders months as "M06"), and Node-vs-browser Intl differences would also
// cause SSR hydration mismatches. These tables keep dates correct everywhere.
const MONTHS_SHORT: Record<Locale, string[]> = {
  az: ["Yan", "Fev", "Mar", "Apr", "May", "İyun", "İyul", "Avq", "Sen", "Okt", "Noy", "Dek"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ru: ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
};

/** The same table, for callers formatting a plain `Date` (not an ISO record). */
export const MONTHS_SHORT_TABLE = MONTHS_SHORT;

const pad2 = (n: number) => String(n).padStart(2, "0");

// Azerbaijan is UTC+4 year-round (no DST since 2016). Render record timestamps in
// Baku time using getUTC* on a shifted instant, so server-side output (the
// runtime is UTC on Vercel/Forge — admin tables + exports) matches the user's
// local clock instead of showing times ~4h off. Times are always 24-hour.
const BAKU_OFFSET_MS = 4 * 60 * 60 * 1000;
const bakuDate = (iso: string) => new Date(new Date(iso).getTime() + BAKU_OFFSET_MS);

export function fmtDate(iso: string | null | undefined, locale?: Locale): string {
  if (!iso) return "–";
  const d = bakuDate(iso);
  const months = MONTHS_SHORT[locale ?? DEFAULT_LOCALE];
  return `${pad2(d.getUTCDate())} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function fmtDateTime(iso: string | null | undefined, locale?: Locale): string {
  if (!iso) return "–";
  const d = bakuDate(iso);
  const months = MONTHS_SHORT[locale ?? DEFAULT_LOCALE];
  return `${pad2(d.getUTCDate())} ${months[d.getUTCMonth()]}, ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

export function fmtTime(iso: string | null | undefined, locale?: Locale): string {
  if (!iso) return "–";
  const d = bakuDate(iso);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

/**
 * Baku calendar-day key (e.g. "2026-06-26"), for grouping timestamps into
 * day buckets (chat date separators). Same Baku-time basis as the formatters
 * above, so two messages on the same local day always share a key.
 */
export function bakuDayKey(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = bakuDate(iso);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

// Long month + weekday tables (same rationale as MONTHS_SHORT above).
const MONTHS_LONG: Record<Locale, string[]> = {
  az: ["Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun", "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ru: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
};
// Weekday names indexed by getDay() (0 = Sunday).
const WEEKDAYS_LONG: Record<Locale, string[]> = {
  az: ["Bazar", "Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  ru: ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"],
};
const WEEKDAYS_SHORT: Record<Locale, string[]> = {
  az: ["B.", "B.E", "Ç.A", "Ç.", "C.A", "C.", "Ş."],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ru: ["вс", "пн", "вт", "ср", "чт", "пт", "сб"],
};

/** Calendar header, e.g. "İyun 2026". */
export function fmtMonthYear(date: Date, locale: Locale = DEFAULT_LOCALE): string {
  return `${MONTHS_LONG[locale][date.getMonth()]} ${date.getFullYear()}`;
}

/** Monday-first short weekday labels for a calendar grid header. */
export function weekdayLabels(locale: Locale = DEFAULT_LOCALE): string[] {
  const w = WEEKDAYS_SHORT[locale];
  return [w[1], w[2], w[3], w[4], w[5], w[6], w[0]];
}

/** Full date, e.g. "Cümə, 12 İyun 2026" (weekday, day month [year]). */
export function fmtLongDate(date: Date, locale: Locale = DEFAULT_LOCALE, withYear = true): string {
  const base = `${WEEKDAYS_LONG[locale][date.getDay()]}, ${date.getDate()} ${MONTHS_LONG[locale][date.getMonth()]}`;
  return withYear ? `${base} ${date.getFullYear()}` : base;
}

/** Short weekday + day + short month, e.g. "Cümə 12 İyun". */
export function fmtWeekdayDayMonth(date: Date, locale: Locale = DEFAULT_LOCALE): string {
  return `${WEEKDAYS_SHORT[locale][date.getDay()]} ${date.getDate()} ${MONTHS_SHORT[locale][date.getMonth()]}`;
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
  if (!iso) return "–";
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

/**
 * Azerbaijani-aware uppercase: "sil" -> "SİL" (dotted İ), "ışıq" -> "IŞIQ".
 * Plain toUpperCase() would wrongly give "SIL". Use for human-facing text.
 */
export function azUpper(s: string): string {
  return s.toLocaleUpperCase("az");
}

export function initials(name: string): string {
  return azUpper(
    name
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join(""),
  );
}

export function titleCase(s: string): string {
  return s.replace(/(^|[-_\s])(\w)/g, (_, sep, ch) => (sep ? " " : "") + azUpper(ch));
}
