/**
 * Search helpers shared by every search-select: accent-free matching
 * ("gence" finds "Gəncə", "turk" finds "Türkiye") and prefix-first ranking.
 */

/** Lowercase and strip Azerbaijani/Russian/Latin diacritics. */
export function fold(s: string): string {
  return s
    .toLocaleLowerCase("az")
    .replace(/ə/g, "e")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ё/g, "е")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

/**
 * Items matching a query on any of their keys: prefix matches first, then
 * the ones that contain it. An empty query returns everything as is.
 */
export function rankMatches<T>(items: T[], query: string, keys: (item: T) => (string | null | undefined)[]): T[] {
  const q = fold(query);
  if (!q) return items;
  const starts: T[] = [];
  const contains: T[] = [];
  for (const item of items) {
    const names = keys(item)
      .filter((k): k is string => !!k)
      .map(fold);
    if (names.some((n) => n.startsWith(q))) starts.push(item);
    else if (names.some((n) => n.includes(q))) contains.push(item);
  }
  return [...starts, ...contains];
}
