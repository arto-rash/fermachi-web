import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Stat, StatusBadge, Field, Avatar, Badge } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { getProviderListing, /* HƏRRAC (disabled): listAuctionEvents, */ listCategories, listCities } from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tAttribute, tBillingUnit, tListingType } from "@/lib/i18n";
import { TractorActions } from "./TractorActions";
import { PremiumButton } from "./PremiumButton";
import { AddListingDialog } from "../AddTractorDialog";

export const dynamic = "force-dynamic";

export default async function ListingDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const [t, locale, categories, /* HƏRRAC (disabled): salesRes, */ cities] = await Promise.all([
    getT(),
    getLocale(),
    listCategories(),
    // HƏRRAC (disabled): restore listAuctionEvents({ status: "open", per_page: 20 }).catch(() => null),
    listCities().catch(() => []),
  ]);
  // HƏRRAC (disabled): no sales to file a lot into; restore `salesRes?.data ?? []`.
  const sales: never[] = [];
  const { id } = await params;
  let listing;
  try {
    listing = await getProviderListing(Number(id));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  const isGoods = listing.type === "goods";
  const attrEntries = Object.entries(listing.attributes ?? {});

  return (
    <div>
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/listings" className="hover:text-[var(--foreground)]">
          {t.owner.tractor.back}
        </Link>
      </div>
      <PageHeader
        title={listing.title}
        subtitle={`${tListingType(t, listing.type)}${
          listing.category ? ` · ${listing.category.name}` : ""
        }`}
        actions={
          <>
            <AddListingDialog categories={categories} cities={cities} sales={sales} editing={listing} trigger="outline" />
            <TractorActions tractorId={listing.id} />
          </>
        }
      />

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <Stat label={t.owner.tractor.status} value={<StatusBadge status={listing.status} />} />
        <Stat
          label={t.owner.tractor.hourlyRate}
          value={listing.price != null ? fmtMoney(listing.price, listing.currency, locale) : "–"}
        />
        <Stat label={t.owner.tractor.perHectare} value={tBillingUnit(t, listing.price_unit)} />
        <Stat
          label={t.owner.tractor.rating}
          value={`★ ${listing.rating_avg.toFixed(1)}`}
          hint={`${listing.rating_count} ${t.common.reviews}`}
        />
      </div>

      {listing.approval_status === "pending" && (
        <div className="mb-4 rounded-lg border border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-[var(--amber-soft)] px-4 py-3 text-sm text-[var(--amber)]">
          {t.moderation.pendingNote}
        </div>
      )}
      {listing.approval_status === "rejected" && (
        <div className="mb-4 rounded-lg border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--red)]">
          <div className="font-semibold">{t.moderation.statusRejected}</div>
          {listing.rejection_reason && (
            <div className="mt-0.5">
              {t.moderation.rejectionReason}: {listing.rejection_reason}
            </div>
          )}
        </div>
      )}

      {/* A lot's price is decided by bidding, and promoting it makes no sense
          while it runs, so the auction card takes the premium slot. */}
      {listing.sale_mode === "auction" && listing.auction ? (
        <div className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <div className="text-xs text-[var(--muted)]">{t.auction.title}</div>
            <div className="font-semibold">{t.auction.status[listing.auction.status]}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted)]">
              {listing.auction.current_price != null ? t.auction.currentBid : t.auction.startingPrice}
            </div>
            <div className="font-semibold">
              {fmtMoney(listing.auction.current_price ?? listing.auction.starting_price, listing.currency, locale)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted)]">{t.auction.bids(listing.auction.bid_count)}</div>
            <div className="font-semibold">{fmtDateTime(listing.auction.ends_at, locale)}</div>
          </div>
          {/* HƏRRAC (disabled): the lot page is parked.
          <Link href={`/auctions/${listing.auction.id}`} className="btn btn-outline btn-sm ml-auto">
            {t.auction.browse}
          </Link>
          */}
        </div>
      ) : (
        <div className="mb-4">
          <PremiumButton
            listingId={listing.id}
            isPremium={!!listing.is_premium}
            premiumUntil={listing.premium_until ?? null}
          />
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          {(() => {
            const photos = listing.photos?.length ? listing.photos : listing.photo_url ? [listing.photo_url] : [];
            if (photos.length === 0) return null;
            return (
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
            );
          })()}
          {!isGoods && (
            <Card>
              <CardHeader title={t.owner.tractor.location} />
              <div className="p-3">
                <MapView
                  height={260}
                  markers={[
                    {
                      x: 50,
                      y: 45,
                      label: listing.title,
                      tone: "primary",
                      pulse: listing.status === "busy",
                    },
                  ]}
                  caption={
                    listing.location.city_name
                      ? listing.location.city_name
                      : listing.location.lat && listing.location.lng
                      ? `lat ${listing.location.lat}, lng ${listing.location.lng}`
                      : t.common.locationUnknown
                  }
                />
              </div>
            </Card>
          )}

          {listing.description && (
            <Card>
              <CardHeader title={t.owner.tractor.description} />
              <div className="p-5 text-sm whitespace-pre-wrap">{listing.description}</div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t.owner.tractor.specs} />
            <div className="p-5 grid grid-cols-2 gap-4">
              <Field label={t.owner.tractor.make} value={tListingType(t, listing.type)} />
              <Field label={t.owner.tractor.model} value={listing.category?.name ?? "–"} />
              <Field
                label={t.owner.tractor.hp}
                value={listing.quantity_available ?? "–"}
              />
              <Field label={t.owner.tractor.reg} value={listing.unit ?? "–"} />
              <Field
                label={t.owner.tractor.radius}
                value={
                  listing.location.service_radius_km
                    ? `${listing.location.service_radius_km} km`
                    : "–"
                }
              />
            </div>
            <div className="px-5 pb-5">
              <div className="text-xs uppercase tracking-wide text-[var(--muted)] mb-2">
                {t.owner.tractor.servicesLabel}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {attrEntries.map(([k, v]) => (
                  <Badge key={k} tone="gray">
                    {tAttribute(t, k)}: {String(v)}
                  </Badge>
                ))}
                {attrEntries.length === 0 && (
                  <span className="text-xs text-[var(--muted)]">{t.owner.tractor.noImplements}</span>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
