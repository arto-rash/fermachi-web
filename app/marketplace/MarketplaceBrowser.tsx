"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { CategoryField } from "@/components/CategoryField";
import type { PageMeta } from "@/components/Pagination";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import type { Category, Listing, ListingType } from "@/lib/api-types";
import { loginHref } from "@/lib/guest";
import { searchMarket, type MarketFilters } from "./actions";

const NEAR_ME_KM = 50;

function Chip({
  label,
  active,
  onClick,
}: {
  label: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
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

/** The web twin of the mobile Discover tab: search, type chips, an opt-in
 *  near-me filter, one compact category selector that opens a drill-down sheet,
 *  and a card grid. Filtering runs on the server (same as mobile), so drilling
 *  into a deep category returns every match, not just the loaded pages. */
export function MarketplaceBrowser({
  categories,
  listings,
  initialMeta,
  homeLat,
  homeLng,
  canOrder = true,
  isGuest = false,
  aiBanner,
  initialType = null,
}: {
  categories: Category[];
  listings: Listing[];
  initialMeta: PageMeta;
  homeLat: number | null;
  homeLng: number | null;
  /** Admins can browse but not order – hides the select CTA. */
  canOrder?: boolean;
  /** Signed-out visitor: cards stay tappable, ordering routes to sign-in. */
  isGuest?: boolean;
  /** Rendered under the results — server-composed, so it can be a server component. */
  aiBanner?: ReactNode;
  /** Preset type filter – home's service cards deep-link with ?type=rental. */
  initialType?: ListingType | null;
}) {
  const t = useT();
  const router = useRouter();
  const hasHome = homeLat != null && homeLng != null;

  const [type, setType] = useState<ListingType | null>(initialType);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [nearMe, setNearMe] = useState(hasHome);

  const [items, setItems] = useState<Listing[]>(listings);
  const [meta, setMeta] = useState<PageMeta>(initialMeta);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const hasMore = meta.current_page < meta.last_page;

  // Categories for the chosen type – the picker only ever shows categories that
  // can actually match (a category belongs to one type).
  const visibleCategories = useMemo(
    () => categories.filter((c) => type === null || c.type === type),
    [categories, type],
  );

  // Debounce only the free-text search; chips/category apply immediately.
  const [debouncedQ, setDebouncedQ] = useState("");
  useEffect(() => {
    const h = setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => clearTimeout(h);
  }, [query]);

  const buildFilters = (q: string): MarketFilters => ({
    type,
    categoryId,
    q,
    lat: nearMe && hasHome ? homeLat : null,
    lng: nearMe && hasHome ? homeLng : null,
    radiusKm: nearMe && hasHome ? NEAR_ME_KM : null,
  });

  // Refetch page 1 from the server whenever a filter changes. The first render
  // is skipped: the initial listings prop is already the matching page 1.
  const reqId = useRef(0);
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    searchMarket(buildFilters(debouncedQ), 1)
      .then((res) => {
        if (id !== reqId.current) return; // a newer request superseded this one
        setItems(res.items);
        setMeta(res.meta);
      })
      .finally(() => {
        if (id === reqId.current) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, categoryId, nearMe, debouncedQ]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await searchMarket(buildFilters(debouncedQ), meta.current_page + 1);
      setItems((prev) => {
        const byId = new Map(prev.map((l) => [l.id, l]));
        for (const l of res.items) byId.set(l.id, l);
        return Array.from(byId.values());
      });
      setMeta(res.meta);
    } finally {
      setLoadingMore(false);
    }
  }

  const types: { value: ListingType | null; label: string }[] = [
    { value: null, label: t.discover.all },
    { value: "rental", label: t.discover.equipment },
    { value: "service", label: t.discover.services },
    { value: "goods", label: t.discover.supplies },
  ];

  return (
    <div className="space-y-4">
      {/* Admins browse read-only; guests get their invitation from GuestBar. */}
      {!canOrder && !isGuest && (
        <div className="rounded-xl bg-[#f0f3ec] text-[var(--muted)] text-sm px-4 py-2.5">
          {t.discover.adminBrowseOnly}
        </div>
      )}
      <input
        className="input"
        placeholder={t.discover.searchPlaceholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="flex flex-wrap gap-2">
        {types.map((ty) => (
          <Chip
            key={ty.label}
            label={ty.label}
            active={type === ty.value}
            onClick={() => {
              setType(ty.value);
              setCategoryId(null);
            }}
          />
        ))}
        {hasHome && (
          <Chip
            label={
              <span className="inline-flex items-center gap-1">
                <Icon name="pin" size={13} />
                {t.discover.nearMe}
              </span>
            }
            active={nearMe}
            onClick={() => setNearMe((v) => !v)}
          />
        )}
      </div>

      {/* One compact category selector that opens a drill-down sheet – the same
          pattern as the mobile Discover tab (no wall of subcategory chips). It
          only appears once a type is chosen, since categories are per type. */}
      {type !== null && visibleCategories.length > 0 && (
        <CategoryField
          categories={visibleCategories}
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
            <div className="font-semibold">
              {loading ? t.common.loading : t.discover.nothingFound}
            </div>
            {!loading && (
              <div className="text-sm text-[var(--muted)] mt-1">
                {t.discover.tryDifferentSearch}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {items.map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                href={`/marketplace/${l.id}`}
                onSelect={
                  canOrder
                    ? (id) => router.push(`/farmer/book?listing_id=${id}`)
                    : isGuest
                      ? // Same button, honest destination: sign in, then come
                        // back to this listing to order it.
                        (id) => router.push(loginHref(`/marketplace/${id}`, "order"))
                      : undefined
                }
              />
            ))}
          </div>
        )}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="btn btn-outline disabled:opacity-60"
          >
            {loadingMore ? t.common.loading : t.discover.loadMore}
          </button>
        </div>
      )}

      {/* After the catalogue: for anyone who didn't find what they came for,
          the assistant is the next thing to try. The bottom padding keeps the
          floating WhatsApp button off the banner's chevron. */}
      {aiBanner && <div className="pt-2 pb-16">{aiBanner}</div>}
    </div>
  );
}
