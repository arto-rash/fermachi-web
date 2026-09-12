/**
 * The agrarian news section at /blog.
 *
 * It came over from the marketing site when that was retired. Its /blog URLs
 * were indexed and showing as Google sitelinks, so the section keeps the same
 * URL space rather than moving to a tidier one: a redirect would throw away
 * what the old pages earned.
 *
 * The hand-written field notes that used to share this surface are gone; only
 * the aggregated news remains, each item a lead summary plus a link back to the
 * publisher. The full story stays with them.
 */

import { getLiveNews } from "./news-scrape";
import type { NewsItem } from "./news";

// Azerbaijani month tokens for display.
const AZ_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avq", "sen", "okt", "noy", "dek"];

/** "2026-07-03" -> "3 iyul 2026" */
export function formatAzDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${AZ_MONTHS[m - 1] ?? ""} ${y}`;
}

export type NewsEntry = NewsItem & {
  /** Human date, derived from `iso`. */
  date: string;
  /** Epoch ms, for sorting and the sitemap. */
  time: number;
};

function decorate(n: NewsItem): NewsEntry {
  return { ...n, date: formatAzDate(n.iso), time: Date.parse(n.iso) || 0 };
}

/** Every item, newest first. Never throws: a dead source falls back to the seed. */
export async function getNews(): Promise<NewsEntry[]> {
  try {
    const items = await getLiveNews();
    return items.map(decorate).sort((a, b) => b.time - a.time);
  } catch {
    return [];
  }
}

export async function findNews(slug: string): Promise<NewsEntry | null> {
  const all = await getNews();
  return all.find((n) => n.slug === slug) ?? null;
}
