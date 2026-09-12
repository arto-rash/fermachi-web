import { unstable_cache } from "next/cache";
import * as cheerio from "cheerio";
import { news as seed, type NewsItem } from "./news";

// Live scraper for the aggregated agrarian news feed. It pulls the latest
// articles from the two public sources at build time and refreshes them every
// few hours via ISR (unstable_cache revalidate + the pages' `revalidate`).
//
// Resilience is the priority: any failed fetch or selector miss degrades
// gracefully. If both sources are unreachable, we serve the bundled snapshot in
// lib/news.ts (the seed). Items we shipped in the seed keep their curated slugs
// so previously indexed /blog/<slug> URLs never 404, even after they roll off
// the upstream feed. Ported from the retired marketing site: the /blog URLs it left
// behind were indexed and ranking, and the seed keeps their slugs alive.

const REVALIDATE = 60 * 60 * 6; // 6 hours
const MAX_PER_SOURCE = 24;
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const sp = (s?: string | null) => (s ?? "").replace(/\s+/g, " ").trim();

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
      // The parsed result is cached by unstable_cache; keep the raw fetch fresh.
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

// --- date + slug helpers ---------------------------------------------------

function azMonth(token: string): number | null {
  const t = token
    .toLowerCase()
    .replace(/i̇/g, "i")
    .replace(/ı/g, "i");
  if (t.startsWith("iyun")) return 6;
  if (t.startsWith("iyul")) return 7;
  const map: Record<string, number> = {
    yan: 1, fev: 2, mar: 3, apr: 4, may: 5,
    avq: 8, sen: 9, okt: 10, noy: 11, dek: 12,
  };
  return map[t.slice(0, 3)] ?? null;
}

// Accepts "03 Iyul 2026" (agro.gov.az) and "12.01.2026" (agrodairy) -> ISO.
function toIso(raw: string): string | null {
  const s = sp(raw);
  const dotted = s.match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/);
  if (dotted) {
    const [, d, m, y] = dotted;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const named = s.match(/(\d{1,2})\s+(\S+)\s+(\d{4})/);
  if (named) {
    const mm = azMonth(named[2]);
    if (mm) return `${named[3]}-${String(mm).padStart(2, "0")}-${named[1].padStart(2, "0")}`;
  }
  return null;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/ə/g, "e").replace(/ç/g, "c").replace(/ğ/g, "g")
    .replace(/i̇/g, "i").replace(/ı/g, "i").replace(/ö/g, "o")
    .replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

function excerptFrom(body: string[], fallback: string): string {
  const first = body[0] ?? "";
  if (!first) return fallback;
  return first.length > 160 ? first.slice(0, 157).replace(/\s+\S*$/, "") + "…" : first;
}

// --- source: Kənd Təsərrüfatı Nazirliyi (agro.gov.az) ----------------------

async function agroArticle(url: string): Promise<{ body: string[]; hero: string }> {
  const html = await fetchHtml(url);
  if (!html) return { body: [], hero: "" };
  const $ = cheerio.load(html);
  const body = $(".text-zoom-js .active--zoom p, .active--zoom p")
    .map((_, p) => sp($(p).text()))
    .get()
    .filter((t) => t.length > 20)
    .slice(0, 5);
  const heroPath = $('img[src*="/740x500/"]').first().attr("src") || "";
  const hero = heroPath ? new URL(heroPath, "https://agro.gov.az").toString() : "";
  return { body, hero };
}

async function scrapeAgro(): Promise<NewsItem[]> {
  const html = await fetchHtml("https://agro.gov.az/az/news");
  if (!html) return [];
  const $ = cheerio.load(html);
  const cards: { url: string; title: string; iso: string; image: string }[] = [];
  $("a.news-list-card, a.main-news-card").each((_, el) => {
    const a = $(el);
    const url = sp(a.attr("href"));
    const title = sp(a.find("p").first().text());
    const iso = toIso(a.find(".news-list-card-data").text());
    const thumb = a.find("img").attr("src") || "";
    const image = thumb
      ? new URL(thumb.replace(/\/\d+x\d+\//, "/740x500/"), "https://agro.gov.az").toString()
      : "";
    if (url && title && iso) cards.push({ url, title, iso, image });
  });

  return Promise.all(
    cards.slice(0, MAX_PER_SOURCE).map(async (c): Promise<NewsItem> => {
      const { body, hero } = await agroArticle(c.url);
      const id = c.url.match(/news\/(\d+)/)?.[1] ?? "";
      return {
        slug: `${slugify(c.title)}-${id}`,
        title: c.title,
        excerpt: excerptFrom(body, c.title),
        iso: c.iso,
        source: "Kənd Təsərrüfatı Nazirliyi",
        sourceShort: "KT Nazirliyi",
        sourceUrl: c.url,
        image: c.image || hero,
        body,
      };
    })
  );
}

// --- source: Agro Dairy (agrodairy.az) -------------------------------------

async function agrodairyArticle(url: string): Promise<string[]> {
  const html = await fetchHtml(url);
  if (!html) return [];
  const $ = cheerio.load(html);
  return $(".news-content > div, .news-content p")
    .map((_, d) => sp($(d).text()))
    .get()
    .filter((t) => t.length > 20)
    .slice(0, 5);
}

async function scrapeAgrodairy(): Promise<NewsItem[]> {
  const html = await fetchHtml("https://www.agrodairy.az/az/news");
  if (!html) return [];
  const $ = cheerio.load(html);
  const cards: { url: string; title: string; iso: string; image: string }[] = [];
  const seen = new Set<string>();
  $("a").each((_, el) => {
    const a = $(el);
    const url = sp(a.attr("href"));
    if (!/^https?:\/\/(www\.)?agrodairy\.az\/az\/news\/[^/]+$/.test(url)) return;
    if (seen.has(url)) return;
    const title = sp(a.find("h4.title, .title").first().text()).replace(/\.$/, "");
    const iso = toIso(a.find("time").first().text());
    const image = a.find("figure img, img").first().attr("src") || "";
    if (url && title && iso) {
      seen.add(url);
      cards.push({ url, title, iso, image });
    }
  });

  return Promise.all(
    cards.slice(0, MAX_PER_SOURCE).map(async (c): Promise<NewsItem> => {
      const body = await agrodairyArticle(c.url);
      return {
        slug: c.url.split("/").pop() || slugify(c.title),
        title: c.title,
        excerpt: excerptFrom(body, c.title),
        iso: c.iso,
        source: "Agro Dairy",
        sourceShort: "Agro Dairy",
        sourceUrl: c.url,
        image: c.image,
        body,
      };
    })
  );
}

// --- merge + cache ---------------------------------------------------------

function mergeWithSeed(live: NewsItem[]): NewsItem[] {
  const seedByUrl = new Map(seed.map((s) => [s.sourceUrl, s]));
  const liveUrls = new Set(live.map((l) => l.sourceUrl));

  const merged: NewsItem[] = live.map((l) => {
    const s = seedByUrl.get(l.sourceUrl);
    if (!s) return l;
    // Keep the curated slug so already-indexed URLs stay stable; take fresh
    // content but fall back to the seed for anything the scrape missed.
    return {
      ...l,
      slug: s.slug,
      excerpt: l.excerpt || s.excerpt,
      image: l.image || s.image,
      body: l.body.length ? l.body : s.body,
    };
  });

  // Seed items no longer on the upstream feed stay available (no gaps, no 404s).
  for (const s of seed) if (!liveUrls.has(s.sourceUrl)) merged.push(s);

  merged.sort((a, b) => (a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : 0));
  return merged;
}

async function scrapeAll(): Promise<NewsItem[]> {
  const [agro, dairy] = await Promise.all([
    scrapeAgro().catch(() => [] as NewsItem[]),
    scrapeAgrodairy().catch(() => [] as NewsItem[]),
  ]);
  const live = [...agro, ...dairy].filter((n) => n.title && n.image && n.iso);
  if (live.length === 0) return [...seed]; // total failure -> bundled snapshot
  return mergeWithSeed(live);
}

const getCached = unstable_cache(scrapeAll, ["fermachi-agro-news-v1"], {
  tags: ["agro-news"],
  revalidate: REVALIDATE,
});

export async function getLiveNews(): Promise<NewsItem[]> {
  try {
    return await getCached();
  } catch {
    return [...seed];
  }
}
