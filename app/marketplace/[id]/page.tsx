import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { ContactReveal } from "./ContactReveal";
import { Avatar, Badge, Card, CardHeader, Chevron, StatusBadge } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { GuestBar } from "@/components/GuestBar";
import { getListing } from "@/lib/services";
import { abs } from "@/lib/site";
import type { Listing } from "@/lib/api-types";
import { getCurrentUser } from "@/lib/session";
import { loginHref } from "@/lib/guest";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney } from "@/lib/format";
import { tAttribute, tBillingUnit, tListingType, tService } from "@/lib/i18n";

export const dynamic = "force-dynamic";

/**
 * Every listing used to inherit the site-wide title, so Google saw thousands of
 * pages calling themselves "Fermachi – Traktor marketplace" and treated them as
 * duplicates of one another. A lot carries its own name and a canonical of its
 * own; an imported partner row points its canonical at the partner, because the
 * listing is theirs and our page is a stub linking out to it.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  let listing: Listing;
  try {
    listing = await getListing(Number(id));
  } catch {
    return { title: "–", robots: { index: false, follow: false } };
  }

  // A lot lives at /auctions/{id}; this URL only redirects there.
  if (listing.sale_mode === "auction" && listing.auction) {
    return { alternates: { canonical: `/auctions/${listing.auction.id}` } };
  }

  const where = [listing.category?.name, listing.provider?.name].filter(Boolean).join(" · ");
  const description = listing.description?.trim()
    ? listing.description.trim().slice(0, 180)
    : [listing.title, where].filter(Boolean).join(" · ");

  return {
    title: listing.title,
    description,
    alternates: {
      canonical: listing.is_external && listing.external_url
        ? listing.external_url
        : `/marketplace/${listing.id}`,
    },
    openGraph: {
      type: "website",
      title: listing.title,
      description,
      url: abs(`/marketplace/${listing.id}`),
      images: listing.photo_url ? [{ url: listing.photo_url }] : undefined,
    },
  };
}

/** Public listing detail – where a Discover card click lands. Browsing only;
 *  the "Order" CTA carries the listing into the booking flow preselected. */
export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Public page: anyone can read a listing; ordering it needs an account.
  const user = await getCurrentUser();
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const { id } = await params;

  let listing;
  try {
    listing = await getListing(Number(id));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  // A lot is bid on, not ordered: its home is the auction page.
  if (listing.sale_mode === "auction" && listing.auction) {
    redirect(`/auctions/${listing.auction.id}`);
  }

  const isGuest = !user;
  const canOrder = !!user && !user.roles.includes("admin");
  const photos = listing.photos?.length
    ? listing.photos
    : listing.photo_url
      ? [listing.photo_url]
      : [];
  const attrEntries = Object.entries(listing.attributes ?? {});
  // Imported listings carry what the price buys ("0.25 litr"); ours bill by the
  // hour, hectare and so on.
  const priceSuffix = listing.is_external
    ? listing.unit
    : listing.price_unit
      ? tBillingUnit(t, listing.price_unit)
      : null;

  return (
    <div>
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/marketplace" className="inline-flex items-center gap-1 hover:text-[var(--foreground)]">
          <Chevron dir="left" size={13} /> {t.listingView.back}
        </Link>
      </div>
      <PageHeader
        title={listing.title}
        subtitle={`${tListingType(t, listing.type)}${
          listing.category_path?.length
            ? ` · ${listing.category_path.map((n) => tService(t, n.slug, n.name)).join(" › ")}`
            : listing.category
              ? ` · ${tService(t, listing.category.slug, listing.category.name)}`
              : ""
        }`}
      />
      {isGuest && <GuestBar next={`/marketplace/${listing.id}`} reason="order" />}

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          {photos.length > 0 && (
            <Card className="overflow-hidden p-0">
              {photos.length === 1 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photos[0]} alt={listing.title} className="w-full h-80 object-contain bg-[var(--background)]" />
              ) : (
                <div className="grid grid-cols-2 gap-1">
                  {photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt={listing.title} className="h-44 w-full object-contain bg-[var(--background)]" />
                  ))}
                </div>
              )}
            </Card>
          )}

          {listing.video_url && (
            <Card className="overflow-hidden p-0">
              <video
                src={listing.video_url}
                controls
                playsInline
                preload="metadata"
                className="max-h-[420px] w-full bg-black"
              />
            </Card>
          )}

          {listing.description && (
            <Card>
              <CardHeader title={t.listingView.about} />
              <div className="p-5 text-sm whitespace-pre-wrap">{listing.description}</div>
            </Card>
          )}

          {attrEntries.length > 0 && (
            <Card>
              <CardHeader title={t.listingView.specs} />
              {/* A labelled list, not a pile of chips reading "production
                  country: AZƏRBAYCAN". Keys are localized where we know them
                  and title-cased otherwise. */}
              <dl className="px-5 py-1 divide-y divide-[var(--border)]">
                {attrEntries.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-xs uppercase tracking-wide text-[var(--muted)] shrink-0">
                      {tAttribute(t, k)}
                    </dt>
                    <dd className="text-sm font-medium text-right">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {/* Sticky on desktop: the price and the one action you came for stay
              in view while you read the description and specs. */}
          <Card className="p-5 space-y-4 lg:sticky lg:top-4">
            {/* Only badges that say something. The type was always shown and
                the status read "Mövcud" on every available listing. */}
            {(listing.is_premium || listing.status !== "available") && (
              <div className="flex items-center justify-between gap-2">
                {listing.is_premium ? (
                  <span className="badge text-white" style={{ background: "var(--accent)" }}>
                    ★ {t.premium.badge}
                  </span>
                ) : (
                  <span />
                )}
                {listing.status !== "available" && <StatusBadge status={listing.status} />}
              </div>
            )}

            <div>
              {listing.price != null ? (
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-[28px] leading-none font-bold text-[var(--primary)]">
                    {fmtMoney(listing.price, listing.currency, locale)}
                  </span>
                  {priceSuffix ? (
                    <span className="text-sm font-medium text-[var(--muted)]">/ {priceSuffix}</span>
                  ) : null}
                </div>
              ) : (
                <div className="text-lg font-semibold text-[var(--muted)]">
                  {t.listingView.priceOnRequest}
                </div>
              )}
              {/* Ratings only once someone has left one: "★ 0.0 · 0 reviews"
                  reads as a bad score rather than as no data. */}
              {listing.rating_count > 0 && (
                <div className="text-sm text-[var(--muted)] mt-1.5">
                  ★ {listing.rating_avg.toFixed(1)} · {listing.rating_count} {t.common.reviews}
                </div>
              )}
              {listing.type === "goods" && listing.quantity_available != null && (
                <div className="text-sm text-[var(--muted)] mt-1.5">
                  {listing.quantity_available} {listing.unit ?? ""}
                </div>
              )}
            </div>

            {/* Imported listings have no Fermachi member behind them; the
                partner shop stands in as the seller. */}
            {(listing.provider || listing.external_store_name) && (
              <div className="flex items-center gap-2 pt-3 border-t border-[var(--border)]">
                <Avatar
                  name={listing.provider?.name ?? listing.external_store_name ?? ""}
                  color="#1f6b3a"
                  size={32}
                />
                <div className="text-sm min-w-0">
                  <div className="text-xs text-[var(--muted)]">{t.listingView.provider}</div>
                  <div className="font-medium truncate">
                    {listing.provider?.name ?? listing.external_store_name}
                  </div>
                </div>
              </div>
            )}

            {listing.is_external ? (
              // Imported listings can't be ordered here, so the action is to
              // reach the seller. Their details are fetched on the click, not
              // rendered with the page, so they stay out of crawler reach.
              <ContactReveal listingId={listing.id} />
            ) : canOrder ? (
              <Link
                href={`/farmer/book?listing_id=${listing.id}`}
                className="btn btn-primary w-full justify-center"
              >
                {t.listingView.order}
              </Link>
            ) : isGuest ? (
              // The CTA stays exactly where a member sees it — same words,
              // same weight — and explains the one step in between.
              <div>
                <Link
                  href={loginHref(`/marketplace/${listing.id}`, "order")}
                  className="btn btn-primary w-full justify-center"
                >
                  {t.listingView.order}
                </Link>
                <p className="text-xs text-[var(--muted)] mt-2 text-center">{t.guest.orderNeedsAccount}</p>
              </div>
            ) : (
              <div className="text-xs text-[var(--muted)]">{t.discover.adminBrowseOnly}</div>
            )}
          </Card>

          {listing.location.city_name && (
            <Card className="p-5">
              <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
                {t.cityPicker.label.replace(" *", "")}
              </div>
              <div className="font-medium mt-1">📍 {listing.location.city_name}</div>
            </Card>
          )}

          {listing.location.service_radius_km != null && (
            <Card className="p-5">
              <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
                {t.listingView.serviceRadius}
              </div>
              <div className="font-medium mt-1">{listing.location.service_radius_km} km</div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
