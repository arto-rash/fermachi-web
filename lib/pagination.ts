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
