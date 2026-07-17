"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import type { PageMeta } from "@/components/Pagination";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { Category, Listing, ListingType } from "@/lib/api-types";
import { loadMoreListings } from "./actions";

const NEAR_ME_KM = 50;

/** Great-circle distance in km – used for the opt-in "near me" filter. */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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

/** The web twin of the mobile Discover tab: search, type + category chips,
 *  an opt-in near-me filter, and a card grid. Same data, same defaults. */
export function MarketplaceBrowser({
  categories,
  listings,
  initialMeta,
  homeLat,
  homeLng,
  canOrder = true,
  initialType = null,
}: {
  categories: Category[];
  listings: Listing[];
  initialMeta: PageMeta;
  homeLat: number | null;
  homeLng: number | null;
  /** Admins can browse but not order – hides the select CTA. */
  canOrder?: boolean;
  /** Preset type filter – home's service cards deep-link with ?type=rental. */
  initialType?: ListingType | null;
}) {
  const t = useT();
  const router = useRouter();
  const [type, setType] = useState<ListingType | null>(initialType);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [nearMe, setNearMe] = useState(true);

  // The full set loaded so far. Filters run client-side over this; "Load more"
  // appends the next server page so distance/category filters cover it too.
  const [items, setItems] = useState<Listing[]>(listings);
  const [meta, setMeta] = useState<PageMeta>(initialMeta);
  const [loadingMore, setLoadingMore] = useState(false);
  const hasMore = meta.current_page < meta.last_page;

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = await loadMoreListings(meta.current_page + 1);
      setItems((prev) => {
        const byId = new Map(prev.map((l) => [l.id, l]));
        for (const l of next.items) byId.set(l.id, l);
        return Array.from(byId.values());
      });
      setMeta(next.meta);
    } finally {
      setLoadingMore(false);
    }
  }

  const hasHome = homeLat != null && homeLng != null;

  const types: { value: ListingType | null; label: string }[] = [
    { value: null, label: t.discover.all },
    { value: "rental", label: t.discover.equipment },
    { value: "service", label: t.discover.services },
    { value: "goods", label: t.discover.supplies },
  ];

  const visibleCategories = useMemo(
    () => categories.filter((c) => type === null || c.type === type),
    [categories, type],
  );

  // Root-to-leaf path of the selected node, driving the refinement chip rows.
  const selectedPath = useMemo(() => {
    if (categoryId == null) return [] as Category[];
    const walk = (nodes: Category[], path: Category[]): Category[] | null => {
      for (const n of nodes) {
        if (n.id === categoryId) return [...path, n];
        const hit = n.children?.length ? walk(n.children, [...path, n]) : null;
        if (hit) return hit;
      }
      return null;
    };
    return walk(visibleCategories, []) ?? [];
  }, [visibleCategories, categoryId]);

  const drillRows = useMemo(
    () =>
      selectedPath
        .filter((n) => n.children?.length)
        .map((n) => ({ parent: n, children: n.children! })),
    [selectedPath],
  );

  // This browser filters client-side, so a parent chip must match its whole
  // subtree - listings attach to leaf categories now.
  const categorySubtree = useMemo(() => {
    if (categoryId == null) return null;
    const node = selectedPath[selectedPath.length - 1];
    const ids = new Set<number>();
    const collect = (n: Category) => {
      ids.add(n.id);
      n.children?.forEach(collect);
    };
    if (node) collect(node);
    else ids.add(categoryId);
    return ids;
  }, [categoryId, selectedPath]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items.filter(
      (l) =>
        (type === null || l.type === type) &&
        (categorySubtree === null || (l.category_id != null && categorySubtree.has(l.category_id))) &&
        (!q || l.title.toLowerCase().includes(q)),
    );
    if (nearMe && hasHome) {
      // Mirror the API's radius filter: located listings within the radius, sorted
      // by distance — but keep listings without coordinates (goods) rather than
      // hiding them, so "nearby" never empties the goods catalogue.
      list = list
        .map((l) => ({
          l,
          d:
            l.location?.lat != null && l.location?.lng != null
              ? haversineKm(homeLat!, homeLng!, l.location.lat, l.location.lng)
              : null,
        }))
        .filter((x) => x.d == null || x.d <= NEAR_ME_KM)
        .sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity))
        .map((x) => (x.d == null ? x.l : { ...x.l, distance_km: x.d }));
    }
    return list;
  }, [items, type, categorySubtree, query, nearMe, hasHome, homeLat, homeLng]);

  return (
    <div className="space-y-4">
      {!canOrder && (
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

      <div className="flex flex-wrap gap-2">
        <Chip
          label={t.discover.allCategories}
          active={categoryId === null}
          onClick={() => setCategoryId(null)}
        />
        {visibleCategories.map((c) => (
          <Chip
            key={c.id}
            label={tService(t, c.slug, c.name)}
            active={selectedPath[0]?.id === c.id}
            onClick={() => setCategoryId(c.id)}
          />
        ))}
      </div>

      {/* One refinement row per drilled level; a parent chip is a complete
          shelf (subtree filtering), each row narrows it - no modal needed. */}
      {drillRows.map((row) => (
        <div key={row.parent.id} className="flex flex-wrap gap-2">
          <Chip
            label={t.discover.wholeCategory(tService(t, row.parent.slug, row.parent.name))}
            active={categoryId === row.parent.id}
            onClick={() => setCategoryId(row.parent.id)}
          />
          {row.children.map((c) => (
            <Chip
              key={c.id}
              label={tService(t, c.slug, c.name)}
              active={selectedPath.some((pnode) => pnode.id === c.id)}
              onClick={() => setCategoryId(c.id)}
            />
          ))}
        </div>
      ))}

      {filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="font-semibold">{t.discover.nothingFound}</div>
          <div className="text-sm text-[var(--muted)] mt-1">
            {t.discover.tryDifferentSearch}
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((l) => (
            <ListingCard
              key={l.id}
              listing={l}
              href={`/marketplace/${l.id}`}
              onSelect={canOrder ? (id) => router.push(`/farmer/book?listing_id=${id}`) : undefined}
            />
          ))}
        </div>
      )}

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
    </div>
  );
}
