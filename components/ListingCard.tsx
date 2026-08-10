"use client";

import { useRouter } from "next/navigation";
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

/**
 * Stand-in for a listing with no photo — a fifth of the imported catalogue.
 * A rolling field with a sun and a type glyph, drawn in the category's tint,
 * so an unphotographed card still looks like part of the product rather than a
 * grey hole in the grid.
 */
function PhotoPlaceholder({
  tint,
  type,
  label,
}: {
  tint: { bg: string; fg: string };
  type: Listing["type"];
  label: string;
}) {
  return (
    <div
      className="h-full w-full relative overflow-hidden"
      style={{ background: tint.bg }}
      aria-label={label}
      role="img"
    >
      <svg
        viewBox="0 0 160 96"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <circle cx="128" cy="26" r="13" fill={tint.fg} opacity="0.18" />
        {/* Two hills, back one lighter, so the tint reads as depth. */}
        <path d="M0 70 Q40 48 80 62 T160 56 V96 H0 Z" fill={tint.fg} opacity="0.13" />
        <path d="M0 80 Q46 62 92 76 T160 72 V96 H0 Z" fill={tint.fg} opacity="0.22" />
        {/* Furrow ticks, fading out to the right. */}
        {[16, 40, 64, 88, 112, 136].map((x, i) => (
          <line
            key={x}
            x1={x}
            y1={86 - i}
            x2={x + 9}
            y2={82 - i}
            stroke={tint.fg}
            strokeOpacity={0.3 - i * 0.03}
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}
      </svg>
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ color: tint.fg }}
      >
        <TypeGlyph type={type} />
      </div>
    </div>
  );
}

/** A simple mark per listing type: machinery, a hand offering service, a sack. */
function TypeGlyph({ type }: { type: Listing["type"] }) {
  const common = {
    width: 34,
    height: 34,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    opacity: 0.65,
  };
  if (type === "rental") {
    return (
      <svg {...common}>
        <circle cx="7" cy="17" r="3.4" />
        <circle cx="18" cy="18" r="2.4" />
        <path d="M4 13h6l1-5h4l1 5h4" />
      </svg>
    );
  }
  if (type === "service") {
    return (
      <svg {...common}>
        <path d="M12 3v7" />
        <path d="M8.5 6.5 12 3l3.5 3.5" />
        <path d="M4 14c3 3 5 4 8 4s5-1 8-4" />
        <path d="M5 19h14" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M8 4h8l-1 3H9L8 4Z" />
      <path d="M9 7c-2 2-3.5 5-3.5 8A5 5 0 0 0 12 20a5 5 0 0 0 6.5-5c0-3-1.5-6-3.5-8" />
    </svg>
  );
}

/**
 * A grid-friendly marketplace card: photo (or tinted placeholder), title,
 * category, price, rating, distance.
 *
 * - `href`  — clicking the card body navigates there (the listing detail page).
 * - `onSelect` — renders a "Select" button that orders the listing. With `href`
 *   set it's a real button (stops propagation); in picker mode (no href) the
 *   whole card is the select control and the button is just a label.
 */
export function ListingCard({
  listing,
  selected = false,
  onSelect,
  href,
}: {
  listing: Listing;
  selected?: boolean;
  onSelect?: (id: number) => void;
  href?: string;
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();

  const categoryName = listing.category?.name ?? null;
  const tint = tintFor(listing.category_id ?? listing.id);
  const hp = listing.attributes?.horsepower;

  // What follows the price. Imported listings carry the real thing the price
  // buys ("0.25 litr"); ours use the billing unit ("saat").
  const priceSuffix = listing.is_external
    ? listing.unit
    : listing.price_unit
      ? tBillingUnit(t, listing.price_unit)
      : null;

  const cls = `card card-hover text-left flex flex-col overflow-hidden w-full ${
    selected ? "ring-2 ring-[var(--primary)] border-[var(--primary)]" : ""
  }`;

  // Imported listings can't be ordered here, so they never offer to be picked.
  const selectCta = onSelect && !listing.is_external ? (
    href ? (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSelect(listing.id);
        }}
        className={`btn btn-sm ${selected ? "btn-primary" : "btn-outline"}`}
      >
        {selected ? t.card.selected : t.card.select}
      </button>
    ) : (
      <span className={`btn btn-sm ${selected ? "btn-primary" : "btn-outline"}`}>
        {selected ? t.card.selected : t.card.select}
      </span>
    )
  ) : null;

  const inner = (
    <>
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
          <PhotoPlaceholder tint={tint} type={listing.type} label={t.card.noPhoto} />
        )}
        <div className="absolute top-2.5 right-2.5">
          <StatusBadge status={listing.status} />
        </div>
        {listing.is_premium && (
          <div className="absolute top-2.5 left-2.5">
            <span
              className="badge inline-flex items-center gap-1 text-white shadow-sm"
              style={{ background: "var(--accent)" }}
            >
              ★ {t.premium.badge}
            </span>
          </div>
        )}
        {listing.is_external && !listing.is_premium && (
          <div className="absolute top-2.5 left-2.5">
            <span className="badge badge-gray bg-white/90 shadow-sm">
              {t.external.badge}
            </span>
          </div>
        )}
        {listing.distance_km != null && (
          <div className="absolute bottom-2.5 left-2.5">
            <span className="badge badge-gray bg-white/90">
              {t.card.distanceAway(listing.distance_km.toFixed(1))}
            </span>
          </div>
        )}
      </div>

      {/* Body. Every row below has a fixed height so that titles, badges,
          sellers and prices line up across a grid row even when one product
          has a two-line name and its neighbour has one. */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="flex items-start justify-between gap-2">
          {/* min-w-0 lets the title wrap instead of pushing the rating out of
              the card and over its own text. */}
          <div className="font-semibold leading-tight line-clamp-2 min-w-0 flex-1 h-[2.5rem]">
            {listing.title}
          </div>
          <div className="text-xs text-[var(--muted)] whitespace-nowrap shrink-0">
            ★ {listing.rating_avg.toFixed(1)}
          </div>
        </div>

        <div className="flex flex-nowrap gap-1.5 overflow-hidden h-6 items-center">
          <Badge tone="blue">{tListingType(t, listing.type)}</Badge>
          {categoryName && (
            <Badge>{tService(t, listing.category?.slug, categoryName)}</Badge>
          )}
        </div>

        {/* Imported listings have no Fermachi member behind them, so the
            partner shop's name stands in for the provider. One line, truncated:
            some shop names are a full legal entity and would otherwise take
            four lines and shove the price out of alignment. */}
        <div className="text-xs text-[var(--muted)] truncate h-4">
          {hp ? `${hp as number} HP · ` : ""}
          {listing.provider?.name ?? listing.external_store_name ?? ""}
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="min-w-0">
            {listing.price != null ? (
              <div className="font-semibold truncate">
                {fmtMoney(listing.price, listing.currency, locale)}
                {priceSuffix ? ` / ${priceSuffix}` : ""}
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
          {selectCta}
        </div>
      </div>
    </>
  );

  // With `href`, the card body navigates to the detail page. We use a div +
  // router.push (not a <Link>) so the Select <button> can be a valid child
  // (a button nested in an anchor is invalid HTML).
  if (href) {
    return (
      <div
        role="link"
        tabIndex={0}
        onClick={() => router.push(href)}
        onKeyDown={(e) => {
          if (e.key === "Enter") router.push(href);
        }}
        className={`${cls} cursor-pointer`}
      >
        {inner}
      </div>
    );
  }

  // Picker mode: the whole card selects the listing.
  const Wrapper: React.ElementType = onSelect ? "button" : "div";
  return (
    <Wrapper
      type={onSelect ? "button" : undefined}
      onClick={onSelect ? () => onSelect(listing.id) : undefined}
      aria-pressed={onSelect ? selected : undefined}
      className={cls}
    >
      {inner}
    </Wrapper>
  );
}
