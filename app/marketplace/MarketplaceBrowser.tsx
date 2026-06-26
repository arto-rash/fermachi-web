"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { useT } from "@/components/LocaleProvider";
import { tService } from "@/lib/i18n";
import type { Category, Listing, ListingType } from "@/lib/api-types";

const NEAR_ME_KM = 150;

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
  label: string;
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
  homeLat,
  homeLng,
  canOrder = true,
}: {
  categories: Category[];
  listings: Listing[];
  homeLat: number | null;
  homeLng: number | null;
  /** Admins can browse but not order – hides the select CTA. */
  canOrder?: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [type, setType] = useState<ListingType | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [nearMe, setNearMe] = useState(false);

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = listings.filter(
      (l) =>
        (type === null || l.type === type) &&
        (categoryId === null || l.category_id === categoryId) &&
        (!q || l.title.toLowerCase().includes(q)),
    );
    if (nearMe && hasHome) {
      // Same semantics as the API's radius filter: located listings only.
      list = list
        .map((l) => ({
          l,
          d:
            l.location?.lat != null && l.location?.lng != null
              ? haversineKm(homeLat!, homeLng!, l.location.lat, l.location.lng)
              : null,
        }))
        .filter((x): x is { l: Listing; d: number } => x.d != null && x.d <= NEAR_ME_KM)
        .sort((a, b) => a.d - b.d)
        .map((x) => ({ ...x.l, distance_km: x.d }));
    }
    return list;
  }, [listings, type, categoryId, query, nearMe, hasHome, homeLat, homeLng]);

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

      <div className="flex gap-2 overflow-x-auto pb-1">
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
            label={`📍 ${t.discover.nearMe}`}
            active={nearMe}
            onClick={() => setNearMe((v) => !v)}
          />
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <Chip
          label={t.discover.allCategories}
          active={categoryId === null}
          onClick={() => setCategoryId(null)}
        />
        {visibleCategories.map((c) => (
          <Chip
            key={c.id}
            label={tService(t, c.slug, c.name)}
            active={categoryId === c.id}
            onClick={() => setCategoryId(c.id)}
          />
        ))}
      </div>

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
              onSelect={canOrder ? (id) => router.push(`/farmer/book?listing_id=${id}`) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
