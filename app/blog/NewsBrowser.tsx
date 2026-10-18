"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { NewsImage } from "@/components/NewsImage";
import { Empty, Icon } from "@/components/ui";
import { fmtDate } from "@/lib/format";

/** What a list card needs (the article body stays on the server). */
export type NewsCard = {
  slug: string;
  title: string;
  excerpt: string;
  iso: string;
  source: string;
  sourceShort: string;
  image: string;
};

const PAGE = 12;

/** Lower-case and fold Azerbaijani letters, so "sigorta" finds "sığorta". */
function fold(s: string): string {
  return s
    .toLocaleLowerCase("az")
    .replace(/ə/g, "e")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g");
}

/**
 * The news page: a search field with a compact source filter, then the
 * magazine front page (lead big, the next two beside it) and a grid of photo
 * cards that grows as you scroll. Searching or filtering swaps the front page
 * for plain results. Newest first throughout.
 */
export function NewsBrowser({ items }: { items: NewsCard[] }) {
  const t = useT();
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);

  const sources = useMemo(() => [...new Set(items.map((n) => n.sourceShort))], [items]);
  const filtering = query.trim() !== "" || source !== null;
  const results = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return items.filter(
      (n) =>
        (source === null || n.sourceShort === source) &&
        words.every((w) => fold(`${n.title} ${n.excerpt}`).includes(w)),
    );
  }, [items, query, source]);

  // Start from the top of the list whenever the filter changes.
  const filterKey = `${query}|${source}`;
  const [lastKey, setLastKey] = useState(filterKey);
  if (lastKey !== filterKey) {
    setLastKey(filterKey);
    setShown(PAGE);
  }

  const visible = results.slice(0, shown);
  const hasMore = shown < results.length;

  // Load the next twelve ~600px before the end. The observer is the main
  // trigger; the scroll check is a backup (observers pause in background tabs,
  // and the page scrolls inside the shell's <main>, which they can miss).
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const near = () => el.getBoundingClientRect().top < window.innerHeight + 600;
    const more = () => setShown((n) => n + PAGE);
    const io = new IntersectionObserver((es) => es[0]?.isIntersecting && more(), { rootMargin: "600px 0px" });
    io.observe(el);
    const onScroll = () => near() && more();
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [hasMore, visible.length]);

  const date = (n: NewsCard) => `${n.sourceShort} · ${fmtDate(n.iso, locale)}`;

  // A story over its photo: the front page's lead and the two beside it.
  // Photos are photos in both themes, so the text on them is fixed white.
  const tile = (n: NewsCard, big: boolean, className = "") => (
    <Link
      key={n.slug}
      href={`/blog/${n.slug}`}
      className={`group relative block overflow-hidden rounded-[20px] bg-[var(--border-soft)] shadow-[var(--shadow-card)] ${className}`}
    >
      <NewsImage src={n.image} eager className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105" />
      <span
        className={`absolute inset-0 ${
          big
            ? "bg-[linear-gradient(to_top,rgba(10,15,12,0.88),rgba(10,15,12,0.25)_55%,transparent_75%)]"
            : "bg-[linear-gradient(to_top,rgba(10,15,12,0.92),rgba(10,15,12,0.45)_60%,transparent_85%)]"
        }`}
      />
      <span className={`absolute inset-x-0 bottom-0 ${big ? "p-5 lg:p-6" : "p-4"}`}>
        <span className="block truncate text-xs font-semibold text-[var(--accent)]">{date(n)}</span>
        <span
          className={`mt-1 font-extrabold leading-[1.25] text-white group-hover:underline ${
            big ? "line-clamp-3 text-xl lg:text-[26px]" : "line-clamp-2 text-[15px]"
          }`}
        >
          {n.title}
        </span>
      </span>
    </Link>
  );

  // A photo card: 16:10 image, then source · date and two lines of title in a
  // fixed height, so every card in a row is the same size.
  const card = (n: NewsCard) => (
    <Link
      key={n.slug}
      href={`/blog/${n.slug}`}
      className="group block overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--card)] transition-transform duration-150 active:scale-[0.98]"
      style={{ boxShadow: "var(--shadow-listing)" }}
    >
      <span className="block aspect-[16/10] overflow-hidden bg-[var(--border-soft)]">
        <NewsImage src={n.image} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
      </span>
      <span className="block h-[84px] p-3">
        <span className="block truncate text-xs font-semibold text-[var(--primary)]">{date(n)}</span>
        <span className="mt-1 line-clamp-2 text-[15px] font-bold leading-[1.3] group-hover:text-[var(--primary)]">{n.title}</span>
      </span>
    </Link>
  );

  // The phone's compact row: thumbnail left, title right, all 88px tall.
  const row = (n: NewsCard) => (
    <Link
      key={n.slug}
      href={`/blog/${n.slug}`}
      className="flex h-[88px] items-start gap-3 overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-2 transition-transform duration-150 active:scale-[0.98]"
    >
      <span className="h-[72px] w-24 shrink-0 overflow-hidden rounded-[10px]">
        <NewsImage src={n.image} className="h-full w-full" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-[var(--primary)]">{date(n)}</span>
        <span className="mt-1 line-clamp-3 text-[13px] font-bold leading-[1.3]">{n.title}</span>
      </span>
    </Link>
  );

  // The list under the front page (or all results while filtering): rows on a
  // phone, two columns of cards on a tablet, three on a laptop.
  const list = (ns: NewsCard[], laptop: NewsCard[]) => (
    <>
      <div className="space-y-3 min-[600px]:hidden">{ns.map(row)}</div>
      <div className="hidden grid-cols-2 gap-4 min-[600px]:grid lg:hidden">{ns.map(card)}</div>
      <div className="hidden grid-cols-3 gap-4 lg:grid">{laptop.map(card)}</div>
    </>
  );

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
      active ? "bg-[var(--card)] text-[var(--primary)] shadow-[var(--shadow-card)]" : "text-[var(--muted)] hover:text-[var(--foreground)]"
    }`;

  const [lead, ...rest] = visible;

  return (
    <div className="space-y-4">
      {/* Search, with the source filter as a small segmented switch (inside
          the field on a laptop, under it on a phone). */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-0 lg:rounded-full lg:border lg:border-[var(--border)] lg:bg-[var(--card)] lg:p-1.5 lg:pl-4">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 lg:border-0 lg:bg-transparent lg:px-0">
          <Icon name="search" size={18} className="shrink-0 text-[var(--muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.newsPage.search}
            aria-label={t.newsPage.search}
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[var(--muted-soft)]"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label={t.common.cancel} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--border-soft)]">
              <Icon name="close" size={16} />
            </button>
          )}
        </label>
        <div className="no-scrollbar flex gap-1 self-start overflow-x-auto rounded-full bg-[var(--border-soft)] p-1 lg:self-auto">
          <button type="button" onClick={() => setSource(null)} className={pill(source === null)}>
            {t.newsPage.allSources}
          </button>
          {sources.map((s) => (
            <button key={s} type="button" onClick={() => setSource(s)} className={pill(source === s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <Empty icon="search" title={t.discover.nothingFound} hint={t.discover.tryDifferentSearch} />
      ) : filtering ? (
        list(visible, visible)
      ) : (
        <>
          {/* Front page. Laptop: the lead big, the next two stacked beside it. */}
          <div className="grid gap-4 lg:h-[420px] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            {tile(lead, true, "aspect-[16/10] lg:aspect-auto")}
            <div className="hidden gap-4 lg:grid lg:grid-rows-2">{rest.slice(0, 2).map((n) => tile(n, false))}</div>
          </div>
          {list(rest, rest.slice(2))}
        </>
      )}

      {hasMore && <div ref={sentinel} className="h-px" aria-hidden />}
    </div>
  );
}
