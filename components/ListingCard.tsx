"use client";

import { useRouter } from "next/navigation";
import { useT, useLocale } from "./LocaleProvider";
import { Badge, Icon, StatusBadge } from "./ui";
import { fmtMoney } from "@/lib/format";
import { tBillingUnit, tListingType, tService } from "@/lib/i18n";
import type { Listing } from "@/lib/api-types";
import { paintScene, sceneFor, type Scene } from "./placeholder-art";

// The app's placeholder tint by listing type (cards.dart _tint).
export function tintFor(type: string): { bg: string; fg: string } {
  if (type === "rental") return { bg: "var(--green-soft)", fg: "var(--green)" };
  if (type === "service") return { bg: "var(--blue-soft)", fg: "var(--blue)" };
  return { bg: "var(--amber-soft)", fg: "var(--amber)" };
}

/** A shade between the tint's background (0) and ink (100), for layered art. */
export const tone = (tint: { bg: string; fg: string }, pct: number) =>
  `color-mix(in srgb, ${tint.fg} ${pct}%, ${tint.bg})`;

/**
 * Stand-in for a listing with no photo (a fifth of the imported catalogue): a
 * drawing of what it is (canister, sack, seed packet, tractor, drone, cow…)
 * over a field at sunrise, in the listing type's tint. The same drawings are in
 * the app (mobile/lib/widgets/placeholder_art.dart).
 */
export function PhotoPlaceholder({
  tint,
  label,
  scene = "machinery",
}: {
  tint: { bg: string; fg: string };
  label: string;
  scene?: Scene;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: tint.bg }} aria-label={label} role="img">
      <svg
        viewBox="0 0 160 120"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: paintScene(scene, tint) }}
      />
    </div>
  );
}

const MODERATION_TONE: Record<string, "amber" | "green" | "red"> = {
  pending: "amber",
  approved: "green",
  rejected: "red",
};

/** "Gəncə · 12 km": where it is, on the photo (as on mobile). */
function placeLabel(l: Listing): string {
  const km = l.distance_km;
  return [
    l.location.city_name || null,
    km != null ? `${km < 10 ? km.toFixed(1) : km.toFixed(0)} km` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * The app's ListingGridCard: 4:3 photo with the place pill, then category,
 * title, seller, and the price with a round cart button that orders straight
 * away. Every row but the title has a fixed height, so a grid row lines up.
 *
 * - `href`: tapping the card opens it (detail page).
 * - `onSelect` with `href`: the cart button orders it.
 * - `onSelect` without `href`: picker mode, the whole card selects it.
 * - `ownerBadges`: status and moderation badges for the seller's own list.
 */
export function ListingCard({
  listing,
  selected = false,
  onSelect,
  href,
  ownerBadges = false,
}: {
  listing: Listing;
  selected?: boolean;
  onSelect?: (id: number) => void;
  href?: string;
  ownerBadges?: boolean;
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const l = listing;

  const category = l.category?.name ? tService(t, l.category.slug, l.category.name) : tListingType(t, l.type);
  // Imported listings carry what the price buys ("0.25 litr"); ours the billing unit.
  const suffix = l.is_external ? (l.unit ? `/${l.unit}` : "") : l.price_unit ? `/${tBillingUnit(t, l.price_unit)}` : "";
  const amount = l.price != null ? fmtMoney(l.price, l.currency, locale) : null;
  const place = placeLabel(l);
  // Imported listings are contact-only, so they never get the cart.
  const canOrder = !!href && !!onSelect && !l.is_external;

  // E · Tarla: no box, the photo carries the card; picker mode rings it.
  const cls = `group flex w-full flex-col gap-1.5 text-left transition-transform duration-150 active:scale-[0.97] ${
    selected ? "rounded-[20px] p-1 ring-2 ring-[var(--primary)]" : ""
  }`;

  const inner = (
    <>
      <div className="relative aspect-[167/132] w-full shrink-0 overflow-hidden rounded-[18px] bg-[var(--card)]" style={{ boxShadow: "var(--shadow-card)" }}>
        {l.photo_url ? (
          // Plain <img> on purpose – avoids next/image remote-host config.
          // Our own photos fill the frame; imported pack shots (often on
          // white) stay whole.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.photo_url} alt={l.title} loading="lazy" className={`h-full w-full ${l.is_external ? "object-contain" : "object-cover"}`} />
        ) : (
          <PhotoPlaceholder tint={tintFor(l.type)} scene={sceneFor(l.type, l.category_path)} label={t.card.noPhoto} />
        )}
        {/* What kind of listing, as a dark glass tag on the photo. */}
        {!ownerBadges && <span className="tag tag-glass absolute left-2 top-2 backdrop-blur-sm">{category}</span>}
        {l.is_premium && (
          <span className={`tag tag-accent absolute ${ownerBadges ? "left-2" : "right-2"} top-2 shadow-[0_1px_4px_rgba(0,0,0,0.18)]`}>
            <Icon name="star" filled size={11} />
            {t.premium.badge}
          </span>
        )}
        {ownerBadges && (
          <span className="absolute right-2 top-2 flex flex-col items-end gap-1">
            <StatusBadge status={l.status} />
            {l.approval_status && l.approval_status !== "approved" && (
              <Badge tone={MODERATION_TONE[l.approval_status] ?? "gray"}>
                {(t.card.moderation as Record<string, string>)[l.approval_status] ?? l.approval_status}
              </Badge>
            )}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-0.5">
        <div className="line-clamp-2 h-9 text-sm font-bold leading-[1.25]">{l.title}</div>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="min-w-0 flex-1 truncate">
            {amount ? (
              <>
                <span className="display text-lg">{amount}</span>
                <span className="text-xs text-[var(--muted)]">{suffix}</span>
              </>
            ) : (
              <span className="text-sm font-bold text-[var(--muted)]">{t.listingView.priceOnRequest}</span>
            )}
          </span>
          {canOrder ? (
            <button
              type="button"
              aria-label={t.card.order}
              title={t.card.order}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSelect!(l.id);
              }}
              className="relative grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] before:absolute before:-inset-2 before:content-[''] active:scale-90"
            >
              <Icon name="cart" size={15} />
            </button>
          ) : (
            l.rating_count > 0 && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold">
                <Icon name="star" filled size={11} className="text-[var(--star)]" />
                {l.rating_avg.toFixed(1)}
              </span>
            )
          )}
        </div>
        <div className="mt-0.5 flex h-4 items-center gap-[3px] truncate text-xs text-[var(--muted)]">
          {place && (
            <>
              <Icon name="pin" size={12} />
              <span className="truncate">{place}</span>
            </>
          )}
        </div>
      </div>
    </>
  );

  // A div with role=link rather than <Link>, so the cart <button> can sit
  // inside it (a button in an anchor is invalid HTML).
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
      onClick={onSelect ? () => onSelect(l.id) : undefined}
      aria-pressed={onSelect ? selected : undefined}
      className={cls}
    >
      {inner}
    </Wrapper>
  );
}
