"use client";

import { useT, useLocale } from "./LocaleProvider";
import { Badge, StatusBadge } from "./ui";
import { fmtMoney } from "@/lib/format";
import { tBillingUnit, tListingType, tService } from "@/lib/i18n";
import type { Listing } from "@/lib/api-types";

// A small palette of tasteful category tints, picked deterministically so the
// same category always lands on the same colour. Used for the placeholder block
// when a listing has no photo_url.
const TINTS: { bg: string; fg: string }[] = [
  { bg: "#e3f3e7", fg: "#19582f" },
  { bg: "#dfeaf8", fg: "#194d80" },
  { bg: "#fbedd2", fg: "#8a5a14" },
  { bg: "#efe6f7", fg: "#5a3a80" },
  { bg: "#fbe1de", fg: "#8a2418" },
  { bg: "#dcf1ef", fg: "#15605a" },
];

function tintFor(seed: number): { bg: string; fg: string } {
  return TINTS[Math.abs(seed) % TINTS.length];
}

/** A grid-friendly marketplace card showing a listing's photo (or a tinted
 *  placeholder), title, category, price, rating, distance, and a select action. */
export function ListingCard({
  listing,
  selected = false,
  onSelect,
}: {
  listing: Listing;
  selected?: boolean;
  onSelect?: (id: number) => void;
}) {
  const t = useT();
  const { locale } = useLocale();

  const categoryName = listing.category?.name ?? null;
  const tint = tintFor(listing.category_id ?? listing.id);
  const initial =
    (categoryName ?? listing.title ?? "?").trim().charAt(0).toUpperCase() || "?";
  const hp = listing.attributes?.horsepower;

  const Wrapper: React.ElementType = onSelect ? "button" : "div";

  return (
    <Wrapper
      type={onSelect ? "button" : undefined}
      onClick={onSelect ? () => onSelect(listing.id) : undefined}
      aria-pressed={onSelect ? selected : undefined}
      className={`card card-hover text-left flex flex-col overflow-hidden w-full ${
        selected
          ? "ring-2 ring-[var(--primary)] border-[var(--primary)]"
          : ""
      }`}
    >
      {/* Photo or tinted placeholder */}
      <div className="relative h-40 w-full shrink-0">
        {listing.photo_url ? (
          // Plain <img> on purpose – avoids next/image remote-host config.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.photo_url}
            alt={listing.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="h-full w-full flex items-center justify-center"
            style={{ background: tint.bg, color: tint.fg }}
            aria-label={t.card.noPhoto}
          >
            <span className="text-4xl font-bold opacity-80">{initial}</span>
          </div>
        )}
        <div className="absolute top-2.5 right-2.5">
          <StatusBadge status={listing.status} />
        </div>
        {listing.distance_km != null && (
          <div className="absolute bottom-2.5 left-2.5">
            <span className="badge badge-gray bg-white/90">
              {t.card.distanceAway(listing.distance_km.toFixed(1))}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="font-semibold leading-tight">{listing.title}</div>
          <div className="text-xs text-[var(--muted)] whitespace-nowrap shrink-0">
            ★ {listing.rating_avg.toFixed(1)}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge tone="blue">{tListingType(t, listing.type)}</Badge>
          {categoryName && (
            <Badge>{tService(t, listing.category?.slug, categoryName)}</Badge>
          )}
        </div>

        <div className="text-xs text-[var(--muted)]">
          {hp ? `${hp as number} HP · ` : ""}
          {t.farmer.book.ownedBy} {listing.provider.name}
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            {listing.price != null ? (
              <div className="font-semibold">
                {fmtMoney(listing.price, listing.currency, locale)}
                {listing.price_unit
                  ? ` / ${tBillingUnit(t, listing.price_unit)}`
                  : ""}
              </div>
            ) : (
              <div className="text-sm text-[var(--muted)]">–</div>
            )}
            {listing.type === "goods" && listing.quantity_available != null && (
              <div className="text-xs text-[var(--muted)]">
                {listing.quantity_available} {listing.unit ?? ""}
              </div>
            )}
          </div>
          {onSelect && (
            <span
              className={`btn btn-sm ${
                selected ? "btn-primary" : "btn-outline"
              }`}
            >
              {selected ? t.card.selected : t.card.select}
            </span>
          )}
        </div>
      </div>
    </Wrapper>
  );
}
