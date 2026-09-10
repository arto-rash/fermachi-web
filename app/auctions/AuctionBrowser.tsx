"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AuctionCard } from "@/components/AuctionCard";
import { CategoryField } from "@/components/CategoryField";
import type { PageMeta } from "@/components/Pagination";
import { useT } from "@/components/LocaleProvider";
import type { Auction, Category } from "@/lib/api-types";
import { searchAuctions, type AuctionFilters } from "./actions";

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-[var(--primary)] border-[var(--primary)] text-white"
          : "bg-white border-[var(--border)] text-[var(--foreground)] hover:bg-[#f0f3ec]"
      }`}
    >
      {label}
    </button>
  );
}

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

  const tabs: { value: AuctionFilters["status"]; label: string }[] = [
    { value: "live", label: t.auction.tabLive },
    { value: "scheduled", label: t.auction.tabScheduled },
    { value: "ended", label: t.auction.tabEnded },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <input
          className="input lg:max-w-md"
          placeholder={t.auction.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="-mx-4 sm:mx-0 px-4 sm:px-0 lg:flex-1 flex gap-2 overflow-x-auto no-scrollbar flex-nowrap">
          {tabs.map((tab) => (
            <Chip
              key={tab.value}
              label={tab.label}
              active={status === tab.value}
              onClick={() => setStatus(tab.value)}
            />
          ))}
        </div>
        <select
          className="input lg:w-56"
          value={sort}
          onChange={(e) => setSort(e.target.value as AuctionFilters["sort"])}
          aria-label={t.auction.sortLabel}
        >
          <option value="ending_soon">{t.auction.sortEnding}</option>
          <option value="newest">{t.auction.sortNewest}</option>
          <option value="price_asc">{t.auction.sortPriceAsc}</option>
          <option value="price_desc">{t.auction.sortPriceDesc}</option>
        </select>
      </div>

      {categories.length > 0 && (
        <CategoryField
          categories={categories}
          value={categoryId}
          onChange={setCategoryId}
          allowAll
          clearable
          placeholder={t.discover.allCategories}
        />
      )}

      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        {items.length === 0 ? (
          <div className="card p-10 text-center">
            <div className="font-semibold">{loading ? t.common.loading : t.auction.nothingFound}</div>
            {!loading && <div className="text-sm text-[var(--muted)] mt-1">{t.auction.tryDifferent}</div>}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4">
            {items.map((a) => (
              <AuctionCard key={a.id} auction={a} href={`/auctions/${a.id}`} />
            ))}
          </div>
        )}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-2">
          <button type="button" onClick={loadMore} disabled={loadingMore} className="btn btn-outline disabled:opacity-60">
            {loadingMore ? t.common.loading : t.auction.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}
