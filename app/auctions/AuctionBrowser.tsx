"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AuctionCard } from "@/components/AuctionCard";
import { CategoryField } from "@/components/CategoryField";
import type { PageMeta } from "@/components/Pagination";
import { useT } from "@/components/LocaleProvider";
import { Empty, Icon, pillClass } from "@/components/ui";
import type { Auction, Category } from "@/lib/api-types";
import { searchAuctions, type AuctionFilters } from "./actions";

/**
 * The lot catalogue: live / upcoming / ended, a category drill-down, search and
 * a sort. Filtering runs on the server (same as the marketplace), so a deep
 * category returns every match rather than only the loaded pages. Live lots
 * refresh on a slow interval so prices and countdowns do not go stale on a
 * page someone leaves open.
 */
export function AuctionBrowser({
  categories,
  auctions,
  initialMeta,
}: {
  categories: Category[];
  auctions: Auction[];
  initialMeta: PageMeta;
}) {
  const t = useT();
  const [status, setStatus] = useState<AuctionFilters["status"]>("live");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [sort, setSort] = useState<AuctionFilters["sort"]>("ending_soon");
  const [query, setQuery] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");

  const [items, setItems] = useState<Auction[]>(auctions);
  const [meta, setMeta] = useState<PageMeta>(initialMeta);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const hasMore = meta.current_page < meta.last_page;

  useEffect(() => {
    const h = setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => clearTimeout(h);
  }, [query]);

  const filters = useMemo<AuctionFilters>(
    () => ({ status, categoryId, q: debouncedQ, sort }),
    [status, categoryId, debouncedQ, sort],
  );

  const reqId = useRef(0);
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    searchAuctions(filters, 1)
      .then((res) => {
        if (id !== reqId.current) return;
        setItems(res.items);
        setMeta(res.meta);
      })
      .finally(() => {
        if (id === reqId.current) setLoading(false);
      });
  }, [filters]);

  // A left-open catalogue would otherwise show yesterday's prices. Only while
  // the tab is visible, and never on the ended shelf, which cannot change.
  useEffect(() => {
    if (status !== "live") return;
    const h = setInterval(() => {
      if (document.hidden) return;
      const id = ++reqId.current;
      searchAuctions(filters, 1).then((res) => {
        if (id !== reqId.current) return;
        setItems(res.items);
        setMeta(res.meta);
      });
    }, 30_000);
    return () => clearInterval(h);
  }, [status, filters]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await searchAuctions(filters, meta.current_page + 1);
      setItems((prev) => {
        const byId = new Map(prev.map((a) => [a.id, a]));
        for (const a of res.items) byId.set(a.id, a);
        return Array.from(byId.values());
      });
      setMeta(res.meta);
    } finally {
      setLoadingMore(false);
    }
  }

  // Load the next page ~400px before the end, as the app does.
  const sentinel = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  });
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => es[0]?.isIntersecting && void loadMoreRef.current(), {
      rootMargin: "400px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, items.length]);

  const tabs: { value: AuctionFilters["status"]; label: string }[] = [
    { value: "live", label: t.auction.tabLive },
    { value: "scheduled", label: t.auction.tabScheduled },
    { value: "ended", label: t.auction.tabEnded },
  ];
  const sorts: { value: AuctionFilters["sort"]; label: string }[] = [
    { value: "ending_soon", label: t.auction.sortEnding },
    { value: "newest", label: t.auction.sortNewest },
    { value: "price_asc", label: t.auction.sortPriceAsc },
    { value: "price_desc", label: t.auction.sortPriceDesc },
  ];

  return (
    <div className="space-y-3">
      {/* The app's header: search, the status pills, then a row with the
          category pill and the sort pills. On a laptop it is one bar, as on
          the news page: search with the status as a segmented switch inside,
          then a quiet row with the category left and the sort right. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-0 lg:rounded-full lg:border lg:border-[var(--border)] lg:bg-[var(--card)] lg:p-1.5 lg:pl-4">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--card)] px-3.5 focus-within:border-[var(--primary)] lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0">
          <Icon name="search" size={18} className="shrink-0 text-[var(--muted)]" />
          <input
            type="search"
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[var(--muted-soft)]"
            placeholder={t.auction.searchPlaceholder}
            aria-label={t.auction.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label={t.common.cancel} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--border-soft)]">
              <Icon name="close" size={16} />
            </button>
          )}
        </label>
        <div className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 min-[600px]:mx-0 min-[600px]:px-0 lg:gap-1 lg:rounded-full lg:bg-[var(--border-soft)] lg:p-1">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatus(tab.value)}
              className={`shrink-0 inline-flex items-center rounded-full font-semibold whitespace-nowrap transition-colors h-9 px-4 text-sm max-lg:border lg:h-8 lg:px-3.5 lg:text-[13px] ${
                status === tab.value
                  ? "max-lg:border-[var(--primary)] max-lg:bg-[var(--primary)] max-lg:text-[var(--primary-foreground)] lg:bg-[var(--card)] lg:text-[var(--primary)] lg:shadow-[var(--shadow-card)]"
                  : "max-lg:border-[var(--border)] max-lg:bg-[var(--card)] max-lg:hover:bg-[var(--border-soft)] lg:text-[var(--muted)] lg:hover:text-[var(--foreground)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 min-[600px]:mx-0 min-[600px]:px-0 lg:px-1">
        {categories.length > 0 && (
          <CategoryField
            variant="pill"
            categories={categories}
            value={categoryId}
            onChange={setCategoryId}
            allowAll
            placeholder={t.request.category}
          />
        )}
        <span className="ml-auto hidden shrink-0 text-xs font-semibold text-[var(--muted)] lg:inline">{t.auction.sortLabel}</span>
        {sorts.map((o) => (
          <button key={o.value} type="button" onClick={() => setSort(o.value)} className={pillClass(sort === o.value, true)}>
            {o.label}
          </button>
        ))}
      </div>

      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        {items.length === 0 ? (
          loading ? (
            <div className="py-16 text-center text-sm text-[var(--muted)]">{t.common.loading}</div>
          ) : (
            <Empty icon="gavel" title={t.auction.nothingFound} hint={t.auction.tryDifferent} />
          )
        ) : (
          <div className="grid grid-cols-2 gap-3 min-[600px]:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
            {items.map((a) => (
              <AuctionCard key={a.id} auction={a} href={`/auctions/${a.id}`} />
            ))}
          </div>
        )}
      </div>

      {hasMore && (
        <div ref={sentinel} className="flex justify-center py-4" aria-live="polite">
          {loadingMore && (
            <span className="h-6 w-6 animate-spin rounded-full border-[2.4px] border-[var(--primary)] border-t-transparent" />
          )}
        </div>
      )}
    </div>
  );
}
