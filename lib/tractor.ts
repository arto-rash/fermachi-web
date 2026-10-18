// Small helpers shared by the tractor job screens (same as mobile's
// tractor_order_screen.dart helpers).
import { fmtDate, MONTHS_SHORT_TABLE } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

/** 67 → "67", 67.5 → "67.5", 67.25 → "67.25". */
export function trimNum(v: number | null | undefined): string {
  if (v == null) return "–";
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
}

/** "12 May 2027 – 18 May 2027" (one date when they're the same day). */
export function dateRange(a: string | null | undefined, b: string | null | undefined, locale?: Locale): string {
  if (!a) return "–";
  if (!b || a === b) return fmtDate(a, locale);
  return `${fmtDate(a, locale)} – ${fmtDate(b, locale)}`;
}

/** Local Y-m-d (never toISOString: that shifts the day across timezones). */
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, "0")}-${`${d.getDate()}`.padStart(2, "0")}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return ymd(new Date(y, m - 1, d + days));
}

/** Tractor label: "John Deere 6R 150 hp", else its name. */
export function tractorLabel(e: { name: string; make?: string | null; model?: string | null; horsepower?: number | null } | null | undefined): string {
  if (!e) return "–";
  const s = [e.make, e.model, e.horsepower ? `${e.horsepower} hp` : null].filter(Boolean).join(" ");
  return s || e.name;
}

/** "12 Okt" (a Y-m-d day, no year): the headline on photo headers. */
export function dayMonth(iso: string | null | undefined, locale: Locale): string {
  if (!iso) return "–";
  const [, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS_SHORT_TABLE[locale][m - 1]}`;
}

/** "12–24 Okt", or "28 Okt – 3 Noy" across months (Y-m-d days). */
export function shortRange(a: string | null | undefined, b: string | null | undefined, locale: Locale): string {
  if (!a) return "–";
  if (!b || a === b) return dayMonth(a, locale);
  if (a.slice(0, 7) === b.slice(0, 7)) return `${Number(a.slice(8, 10))}–${dayMonth(b, locale)}`;
  return `${dayMonth(a, locale)} – ${dayMonth(b, locale)}`;
}
