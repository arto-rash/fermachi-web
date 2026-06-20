import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Stat, StatusBadge, Field, Avatar, Badge } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { getProviderListing, listCategories } from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney } from "@/lib/format";
import { tBillingUnit, tListingType } from "@/lib/i18n";
import { TractorActions } from "./TractorActions";
import { AddListingDialog } from "../AddTractorDialog";

export const dynamic = "force-dynamic";

export default async function ListingDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const [t, locale, categories] = await Promise.all([getT(), getLocale(), listCategories()]);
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
        <Link href="/owner/fleet" className="hover:text-[var(--foreground)]">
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
            <AddListingDialog categories={categories} editing={listing} trigger="outline" />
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
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t.moderation.pendingNote}
        </div>
      )}
      {listing.approval_status === "rejected" && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <div className="font-semibold">{t.moderation.statusRejected}</div>
          {listing.rejection_reason && (
            <div className="mt-0.5">
              {t.moderation.rejectionReason}: {listing.rejection_reason}
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          {(() => {
            const photos = listing.photos?.length ? listing.photos : listing.photo_url ? [listing.photo_url] : [];
            if (photos.length === 0) return null;
            return (
              <Card className="overflow-hidden p-0">
                <div className="flex gap-1 overflow-x-auto">
                  {photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt={listing.title} className="h-80 w-auto max-w-full flex-shrink-0 object-cover" />
                  ))}
                </div>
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
                    listing.location.lat && listing.location.lng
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
                    {k.replace(/_/g, " ")}: {String(v)}
                  </Badge>
                ))}
                {attrEntries.length === 0 && (
                  <span className="text-xs text-[var(--muted)]">{t.owner.tractor.noImplements}</span>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title={t.owner.tractor.operatorLabel} />
            <div className="p-5">
              {listing.operator ? (
                <div className="flex items-center gap-3">
                  <Avatar name={listing.operator.name} color="#1f6b3a" />
                  <div>
                    <div className="font-medium">{listing.operator.name}</div>
                    <div className="text-xs text-[var(--muted)]">
                      ★ {listing.operator.rating_avg.toFixed(1)} · {listing.operator.phone ?? "–"}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-[var(--muted)]">{t.owner.tractor.noOperator}</div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
