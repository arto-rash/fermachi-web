"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { CategoryField } from "@/components/CategoryField";
import type { PageMeta } from "@/components/Pagination";
import { useT } from "@/components/LocaleProvider";
import { Empty, Icon, pillClass } from "@/components/ui";
import { categoryInSegment, machinerySaleIds, type Category, type Listing, type Segment } from "@/lib/api-types";
import { loginHref } from "@/lib/guest";
import { searchMarket, type MarketFilters } from "./actions";

const NEAR_ME_KM = 50;
/** The member's last near-me choice, so turning it off sticks. */
const NEAR_ME_KEY = "fm_near_me";

type Point = { lat: number; lng: number };

function readChoice(): string | null {
  try {
    return localStorage.getItem(NEAR_ME_KEY);
  } catch {
    return null;
  }
}
function saveChoice(v: "on" | "off") {
  try {
    localStorage.setItem(NEAR_ME_KEY, v);
  } catch {
    /* private mode: the choice just isn't remembered */
  }
}
function currentPosition(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      reject,
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  });
}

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
      className={pillClass(active)}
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
  requestAction,
  initialSegment = null,
  initialQuery = "",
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
  /** "Post a request", shown at the end of the filter row on laptops
   *  (phones and tablets reach it from the "+" sheet). */
  requestAction?: ReactNode;
  /** Preset shelf – home's service cards deep-link with ?type=rental. */
  initialSegment?: Segment | null;
  /** A search carried over from Əsas (?q=); the first page already matches it. */
  initialQuery?: string;
}) {
  const t = useT();
  const router = useRouter();
  // The registration pin, only a fallback now: "near me" means where the
  // device is, which for a farmer is usually not where they signed up.
  const home: Point | null = homeLat != null && homeLng != null ? { lat: homeLat, lng: homeLng } : null;

  const [segment, setSegment] = useState<Segment | null>(initialSegment);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [query, setQuery] = useState(initialQuery);
  // Off until a position is known. Never prompts on page load; it switches
  // itself on only when the browser has already granted location.
  const [nearMe, setNearMe] = useState(false);
  const [here, setHere] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [nearNote, setNearNote] = useState<string | null>(null);

  async function enableNearMe(silent: boolean) {
    setLocating(true);
    setNearNote(null);
    try {
      setHere(await currentPosition());
      setNearMe(true);
      saveChoice("on");
    } catch {
      if (home) {
        setHere(home);
        setNearMe(true);
        saveChoice("on");
      } else if (!silent) {
        setNearNote(t.discover.nearMeFailed);
      }
    } finally {
      setLocating(false);
    }
  }

  function toggleNearMe() {
    if (locating) return;
    if (nearMe) {
      setNearMe(false);
      saveChoice("off");
    } else {
      void enableNearMe(false);
    }
  }

  // Returning member who already allowed location: turn it back on quietly.
  useEffect(() => {
    if (readChoice() === "off" || !navigator.permissions) return;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted") void enableNearMe(true);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [items, setItems] = useState<Listing[]>(listings);
  const [meta, setMeta] = useState<PageMeta>(initialMeta);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const hasMore = meta.current_page < meta.last_page;

  // Machinery for sale is `goods` but belongs on the Texnika shelf, so the
  // picker needs the tree to decide, not the type alone.
  const saleIds = useMemo(() => machinerySaleIds(categories), [categories]);

  // Only categories that can actually match the chosen shelf.
  const visibleCategories = useMemo(
    () => categories.filter((c) => segment === null || categoryInSegment(c, segment, saleIds)),
    [categories, segment, saleIds],
  );

  // Debounce only the free-text search; chips/category apply immediately.
  const [debouncedQ, setDebouncedQ] = useState(initialQuery);
  useEffect(() => {
    const h = setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => clearTimeout(h);
  }, [query]);

  const buildFilters = (q: string): MarketFilters => ({
    segment,
    categoryId,
    q,
    lat: nearMe && here ? here.lat : null,
    lng: nearMe && here ? here.lng : null,
    radiusKm: nearMe && here ? NEAR_ME_KM : null,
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
  }, [segment, categoryId, nearMe, here, debouncedQ]);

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

  // Load the next page ~600px before the end, as the app does.
  const sentinel = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  });
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => es[0]?.isIntersecting && void loadMoreRef.current(), {
      rootMargin: "600px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, items.length]);

  const types: { value: Segment | null; label: string }[] = [
    { value: null, label: t.discover.all },
    { value: "machinery", label: t.discover.equipment },
    { value: "services", label: t.discover.services },
    { value: "supplies", label: t.discover.supplies },
  ];

  return (
    <div className="space-y-3">
      {/* Admins browse read-only; guests get their invitation from GuestBar. */}
      {!canOrder && !isGuest && (
        <div className="rounded-xl bg-[var(--border-soft)] text-[var(--muted)] text-sm px-4 py-2.5">
          {t.discover.adminBrowseOnly}
        </div>
      )}

      {/* The assistant sits above the catalogue, where the app puts it on
          home: it's the fastest answer for someone who doesn't know what to
          search for yet. */}
      {aiBanner}

      {/* On a laptop the search and the filters sit on one line: a single input
          stretched across 1200px reads as an empty page, not a search. */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        {/* "Near me" narrows the search rather than picking a shelf, so it
            lives inside the search field as a quiet toggle: a solid button
            beside it read as a second selected chip. */}
        <div className="lg:max-w-md lg:flex-1">
          <div className="relative">
            <input
              className="input w-full"
              // Inline: the unlayered .input padding outranks a Tailwind pr-*.
              style={{ paddingRight: "9rem", fontSize: 15 }}
              placeholder={t.discover.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {/* Quiet on purpose: off it's muted text with a pin, on it's a soft
                green pill with a filled pin. A solid chip read as a second
                selected shelf. */}
            <button
              type="button"
              onClick={toggleNearMe}
              disabled={locating}
              aria-pressed={nearMe}
              className={`absolute right-1.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-[5px] rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
                nearMe ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "text-[var(--muted)] hover:bg-[var(--border-soft)]"
              }`}
            >
              {locating ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <Icon name="pin" filled={nearMe} size={14} />
              )}
              {locating ? t.discover.locating : t.discover.nearMe}
            </button>
          </div>
          {nearNote && <p className="mt-1.5 text-xs text-[var(--danger)]">{nearNote}</p>}
        </div>

        {/* One rail that scrolls: four chips wrapping onto a second line at
          phone width looked broken. Negative margins let it bleed to the
          screen edges like the app's rails. */}
      <div className="-mx-4 min-[600px]:mx-0 px-4 min-[600px]:px-0 lg:flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar flex-nowrap py-1.5 -my-1.5">
        {types.map((ty) => (
          <Chip
            key={ty.label}
            label={ty.label}
            active={segment === ty.value}
            onClick={() => {
              setSegment(ty.value);
              setCategoryId(null);
            }}
          />
        ))}
        </div>
        {/* Wrapper toggles: .btn sets display, which would beat `hidden`. */}
        {requestAction && <span className="hidden lg:block shrink-0">{requestAction}</span>}
      </div>

      {/* One compact category selector that opens a drill-down sheet – the same
          pattern as the mobile Discover tab (no wall of subcategory chips). It
          only appears once a type is chosen, since categories are per type. */}
      {segment !== null && visibleCategories.length > 0 && (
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
          loading ? (
            <div className="py-16 text-center text-sm text-[var(--muted)]">{t.common.loading}</div>
          ) : (
            <Empty icon="search" title={t.discover.nothingFound} hint={t.discover.tryDifferentSearch} />
          )
        ) : (
          // Two columns on a phone; as many ~220px cards as fit above that.
          <div className="grid grid-cols-2 gap-3 min-[600px]:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
            {items.map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                href={`/marketplace/${l.id}`}
                onSelect={
                  canOrder
                    ? (id) => router.push(`/book?listing_id=${id}`)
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

      {/* Infinite scroll: the next page loads as this comes into view. */}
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
