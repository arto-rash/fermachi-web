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

// Words that say nothing about the topic (and the ministry's boilerplate).
const STOP = new Set(
  "və ilə üçün olan olub edib edir edilib bu da də ki ən çox daha sonra kimi görə qədər həm artıq " +
    "nazir nazirlik nazirliyi kənd təsərrüfatı təsərrüfat azərbaycan respublikası respublika il ilin tarixində " +
    "keçirilib keçirildi barədə haqqında ərzində üzrə"
    .split(" "),
);

/** Rough stems: Azerbaijani adds suffixes, so the first five letters match
 *  "sığorta" with "sığortalanması" and "fermer" with "fermerlər". */
function stems(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of text.toLocaleLowerCase("az").split(/[^\p{L}]+/u)) {
    if (w.length < 4 || STOP.has(w)) continue;
    out.add(w.slice(0, 5));
  }
  return out;
}

/**
 * The stories to show beside an article: up to `n` on the same topic (shared
 * stems in title and excerpt, the title counting double), then the stories
 * published just before and after it. Never just "the newest few", which
 * made every article show the same three.
 */
export function relatedNews(item: NewsEntry, all: NewsEntry[], n = 3): NewsEntry[] {
  const title = stems(item.title);
  const body = stems(item.excerpt);
  const scored = all
    .filter((o) => o.slug !== item.slug)
    .map((o) => {
      const ot = stems(o.title);
      const ob = stems(o.excerpt);
      let score = 0;
      for (const s of title) score += (ot.has(s) ? 2 : 0) + (ob.has(s) ? 1 : 0);
      for (const s of body) score += (ot.has(s) ? 1 : 0) + (ob.has(s) ? 0.5 : 0);
      return { o, score, gap: Math.abs(o.time - item.time) };
    });
  const picked = scored
    .filter((s) => s.score >= 2)
    .sort((a, b) => b.score - a.score || a.gap - b.gap)
    .slice(0, n)
    .map((s) => s.o);

  // Fill with the stories nearest in time, alternating before and after.
  const i = all.findIndex((o) => o.slug === item.slug);
  for (let d = 1; picked.length < n && (i - d >= 0 || i + d < all.length); d++) {
    for (const j of [i + d, i - d]) {
      const o = all[j];
      if (o && o.slug !== item.slug && !picked.includes(o) && picked.length < n) picked.push(o);
    }
  }
  return picked;
}
