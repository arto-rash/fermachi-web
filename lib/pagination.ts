// Shared pagination knobs for the server-rendered list pages.

/** Rows per page for admin tables and member list pages. */
export const PAGE_SIZE = 20;

/** Cards per "page" for the marketplace grid (loaded incrementally via Load more). */
export const MARKET_PAGE_SIZE = 48;

/** Parse a `?page=` query value into a 1-based page number (defaults to 1). */
export function toPage(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/** Query params as the list pages pass them around (empty values are dropped). */
export type ListParams = Record<string, string | number | undefined | null>;

/** A list URL with `overrides` applied on top of the current params. */
export function listHref(basePath: string, params: ListParams, overrides: ListParams = {}): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...overrides })) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  const q = sp.toString();
  return q ? `${basePath}?${q}` : basePath;
}

/** The first value of a search param, trimmed; undefined when blank. */
export function param(value: string | string[] | undefined): string | undefined {
  const v = (Array.isArray(value) ? value[0] : value)?.trim();
  return v ? v : undefined;
}
