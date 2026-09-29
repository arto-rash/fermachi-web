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
 * A tractor working a ploughed field under a low sun, drawn in the category's
 * tint, so an unphotographed card still reads as farmland rather than as a grey
 * hole in the grid.
 */
function PhotoPlaceholder({
  tint,
  label,
}: {
  tint: { bg: string; fg: string };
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
        {/* A tractor working the near hill. Drawn in the same tint at full
            strength so it reads as the subject, with the field behind it. */}
        <g fill={tint.fg} opacity="0.62">
          <path d="M44 66h13l2-7h7l1 7h6a2 2 0 0 1 2 2v5H44z" />
          <rect x="47" y="55" width="3" height="9" rx="1.5" />
          <circle cx="52" cy="76" r="7" />
          <circle cx="72" cy="78" r="4.6" />
        </g>
        <g fill={tint.bg}>
          <circle cx="52" cy="76" r="3.1" />
          <circle cx="72" cy="78" r="2" />
        </g>
        {/* Exhaust puffs. */}
        <g fill={tint.fg}>
          <circle cx="48" cy="50" r="2.4" opacity="0.3" />
          <circle cx="45" cy="45" r="1.8" opacity="0.2" />
          <circle cx="47" cy="40" r="1.2" opacity="0.12" />
        </g>
      </svg>
    </div>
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

  const cls = `card card-hover card-listing text-left flex flex-col overflow-hidden w-full ${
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
      <div className="relative h-40 w-full shrink-0 bg-[var(--background)]">
        {listing.photo_url ? (
          // Plain <img> on purpose – avoids next/image remote-host config.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.photo_url}
            alt={listing.title}
            className="h-full w-full object-contain"
          />
        ) : (
          <PhotoPlaceholder tint={tint} label={t.card.noPhoto} />
        )}
        {/* Only badges that distinguish this card from its neighbours. The
            status badge used to sit here and read "Mövcud" on every single
            card, because discovery only ever returns available listings. */}
        {listing.status !== "available" && (
          <div className="absolute top-2.5 right-2.5">
            <StatusBadge status={listing.status} />
          </div>
        )}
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
        {(listing.distance_km != null || listing.location.city_name) && (
          <div className="absolute bottom-2.5 left-2.5">
            <span className="badge badge-gray bg-white/90 backdrop-blur-sm">
              {[
                listing.location.city_name ? `📍 ${listing.location.city_name}` : null,
                listing.distance_km != null ? t.card.distanceAway(listing.distance_km.toFixed(1)) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
        )}
      </div>

      {/* Body. The one-line rows keep a fixed height so they line up across a
          grid row. The title does NOT: reserving two lines for it left 21px of
          dead air under every single-line name, which is most of them, and the
          price row is pinned to the bottom anyway. */}
      <div className="p-3.5 flex flex-col gap-1.5 flex-1">
        {/* Category first, small and quiet: it orients you before you read the
            name. One chip, one line. The type badge that used to sit beside it
            said "Mallar" on every goods card while the real category wrapped to
            two lines and knocked the row out of alignment. */}
        <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--primary)] truncate h-4">
          {categoryName
            ? tService(t, listing.category?.slug, categoryName)
            : tListingType(t, listing.type)}
        </div>

        <div className="font-semibold leading-snug line-clamp-2 text-[15px]">
          {listing.title}
        </div>

        {/* Who is behind it. One line: some shop names are a full legal entity
            and would otherwise take four lines. */}
        <div className="text-xs text-[var(--muted)] truncate h-4">
          {hp ? `${hp as number} HP · ` : ""}
          {listing.provider?.name ?? listing.external_store_name ?? ""}
        </div>

        {/* Centred, not bottom-aligned: the button is 46px tall and the price
            is one 20px line, so aligning their bottoms dropped the price to the
            foot of the row and opened a gap under the seller. */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            {listing.price != null ? (
              <div className="truncate">
                <span className="text-[17px] font-bold text-[var(--primary)]">
                  {fmtMoney(listing.price, listing.currency, locale)}
                </span>
                {priceSuffix ? (
                  <span className="text-xs text-[var(--muted)]"> / {priceSuffix}</span>
                ) : null}
              </div>
            ) : (
              <div className="text-sm text-[var(--muted)]">{t.listingView.priceOnRequest}</div>
            )}
            {/* Ratings only once someone has actually left one. "★ 0.0" on
                every card is noise that reads as a bad score. */}
            {listing.rating_count > 0 && (
              <div className="text-xs text-[var(--muted)]">
                ★ {listing.rating_avg.toFixed(1)} ({listing.rating_count})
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
