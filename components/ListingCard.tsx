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
  const price = l.price != null ? `${fmtMoney(l.price, l.currency, locale)}${suffix}` : t.listingView.priceOnRequest;
  const place = placeLabel(l);
  // Imported listings are contact-only, so they never get the cart.
  const canOrder = !!href && !!onSelect && !l.is_external;

  const cls = `group flex w-full flex-col overflow-hidden rounded-[20px] border bg-[var(--card)] text-left transition-transform duration-150 active:scale-[0.97] ${
    selected ? "border-[var(--primary)] ring-2 ring-[var(--primary)]" : "border-[var(--border)]"
  }`;

  const inner = (
    <>
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[var(--border-soft)]">
        {l.photo_url ? (
          // Plain <img> on purpose – avoids next/image remote-host config.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.photo_url} alt={l.title} loading="lazy" className="h-full w-full object-contain" />
        ) : (
          <PhotoPlaceholder tint={tintFor(l.type)} scene={sceneFor(l.type, l.category_path)} label={t.card.noPhoto} />
        )}
        {l.is_premium && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-[3px] rounded-full bg-[var(--accent)] px-2 py-[3px] text-xs font-extrabold text-white shadow-[0_1px_4px_rgba(0,0,0,0.18)]">
            <Icon name="star" filled size={11} />
            {t.premium.badge}
          </span>
        )}
        {/* White on the photo in both appearances, so the ink is fixed too. */}
        {place && (
          <span className="absolute bottom-2 left-2 inline-flex max-w-[calc(100%-16px)] items-center gap-[3px] rounded-full bg-white/[0.92] px-2 py-[3px] text-[11px] font-semibold text-[#0f1a14]">
            <Icon name="pin" filled size={11} className="text-[#c0392b]" />
            <span className="truncate">{place}</span>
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

      <div className="flex flex-1 flex-col px-3 pb-3 pt-2">
        <div className="h-3.5 truncate text-[10px] font-bold uppercase leading-[14px] tracking-[0.4px] text-[var(--primary)]">
          {category.toLocaleUpperCase(locale === "az" ? "az" : locale)}
        </div>
        <div className="mt-[3px] line-clamp-2 text-[13px] font-bold leading-[1.3]">{l.title}</div>
        <div className="mt-[3px] h-[15px] truncate text-xs leading-[15px] text-[var(--muted-soft)]">
          {l.provider?.name ?? l.external_store_name ?? ""}
        </div>
        <div className="mt-auto flex items-center gap-1.5 pt-2">
          <span className="min-w-0 flex-1 truncate text-base font-extrabold text-[var(--primary)]">{price}</span>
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
              <Icon name="cart" size={16} />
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
        style={{ boxShadow: "var(--shadow-listing)" }}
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
      style={{ boxShadow: "var(--shadow-listing)" }}
    >
      {inner}
    </Wrapper>
  );
}
