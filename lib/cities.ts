/**
 * The cities and districts a listing can be in (served by GET /api/cities),
 * plus the lookups the picker needs: accent-free search, nearest place to a
 * coordinate, and a best guess from free-text like a profile's region.
 */

import type { Locale } from "@/lib/i18n";

export interface City {
  slug: string;
  name: Record<Locale, string>;
  lat: number;
  lng: number;
}

/** How far from a town centre a point may be and still count as "in" it (mirrors the API). */
export const NEAREST_MAX_KM = 60;

/** Lowercase and strip Azerbaijani/Russian diacritics so "gence" finds "Gəncə". */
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

/** Cities matching a query in any locale; prefix matches first. */
export function searchCities(cities: City[], query: string): City[] {
  const q = fold(query);
  if (!q) return cities;
  const starts: City[] = [];
  const contains: City[] = [];
  for (const c of cities) {
    const names = [c.name.az, c.name.en, c.name.ru, c.slug].map(fold);
    if (names.some((n) => n.startsWith(q))) starts.push(c);
    else if (names.some((n) => n.includes(q))) contains.push(c);
  }
  return [...starts, ...contains];
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** The closest place to a point, or null when nothing is within reach. */
export function nearestCity(cities: City[], lat: number, lng: number): City | null {
  let best: City | null = null;
  let bestKm = Infinity;
  for (const c of cities) {
    const km = distanceKm(lat, lng, c.lat, c.lng);
    if (km < bestKm) {
      best = c;
      bestKm = km;
    }
  }
  return bestKm <= NEAREST_MAX_KM ? best : null;
}

/**
 * Best guess from free text (a profile's "Gəncə şəhəri", "Quba rayonu"):
 * the longest city name found inside it.
 */
export function guessCity(cities: City[], text: string | null | undefined): City | null {
  if (!text) return null;
  const t = fold(text);
  let best: City | null = null;
  let bestLen = 0;
  for (const c of cities) {
    for (const n of [c.name.az, c.name.en, c.name.ru].map(fold)) {
      if (n.length > bestLen && t.includes(n)) {
        best = c;
        bestLen = n.length;
      }
    }
  }
  return best;
}
