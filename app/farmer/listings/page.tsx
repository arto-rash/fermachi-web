import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Card, Badge, Empty, StatusBadge } from "@/components/ui";
import { listAuctionEvents, listCategories, listCities, listProviderListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney } from "@/lib/format";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { tBillingUnit, tListingType } from "@/lib/i18n";
import { AddListingDialog } from "./AddTractorDialog";

export const dynamic = "force-dynamic";

export default async function ListingsList({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, locale, listingsRes, categories, salesRes, cities] = await Promise.all([
    getT(),
    getLocale(),
    listProviderListings({ page, per_page: PAGE_SIZE }),
    listCategories(),
    // Sales a lot can be filed into. Best-effort: the form still works
    // without them, the lot just runs on its own clock.
    listAuctionEvents({ status: "open", per_page: 20 }).catch(() => null),
    // Best-effort too: without it the form simply skips the city field.
    listCities().catch(() => []),
  ]);
  const sales = salesRes?.data ?? [];
  const listings = pickArray(listingsRes);

  return (
    /* Room for the FAB so it never sits on top of the last card. */
    <div className="pb-16 lg:pb-0">
      <PageHeader
        title={t.owner.fleet.title}
        subtitle={t.owner.fleet.subtitleN(listingsRes.meta.total)}
        /* On phones the FAB is the opener, so the header keeps one on desktop
           only. `.btn` is inline-flex, which beats Tailwind's `hidden`, hence
           the wrapper. */
        actions={
          <span className="hidden lg:inline-flex">
            <AddListingDialog categories={categories} cities={cities} defaultRegion={user.region} sales={sales} />
          </span>
        }
      />

      {listings.length === 0 ? (
        <Card className="p-4">
          <Empty
            icon="tag"
            hint={t.owner.fleet.noFleetHint}
            action={<AddListingDialog categories={categories} cities={cities} defaultRegion={user.region} sales={sales} />}
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((l) => (
            <Card key={l.id}>
              <div className="h-32 relative bg-[var(--primary)] overflow-hidden rounded-t-2xl">
                {l.photo_url && (
                  /* Plain <img> on purpose – avoids next/image remote-host config. */
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={l.photo_url}
                    alt={l.title}
                    className="absolute inset-0 h-full w-full object-contain bg-[var(--background)]"
                  />
                )}
                {l.photo_url && (
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                )}
                <div className="absolute top-3 right-3">
                  <StatusBadge status={l.status} />
                </div>
                <div className="absolute bottom-3 left-3 text-white">
                  <div className="font-semibold">{l.title}</div>
                  <div className="text-xs opacity-80">
                    {l.category?.name ?? tListingType(t, l.type)}
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="blue">{tListingType(t, l.type)}</Badge>
                  {l.category && <Badge>{l.category.name}</Badge>}
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--muted)]">{t.owner.fleet.hourly}</span>
                  <span className="font-semibold">
                    {l.price != null ? fmtMoney(l.price, l.currency, locale) : "–"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--muted)]">{t.owner.fleet.perHectare}</span>
                  <span className="font-semibold">{tBillingUnit(t, l.price_unit)}</span>
                </div>
                {l.type === "goods" ? (
                  <div className="flex justify-between text-xs text-[var(--muted)]">
                    <span>{t.common.quantity}</span>
                    <span className="font-medium text-[var(--foreground)]">
                      {l.quantity_available != null ? `${l.quantity_available} ${l.unit ?? ""}` : "–"}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-xs text-[var(--muted)]">
                      <span>{t.owner.fleet.serviceRadius}</span>
                      <span className="font-medium text-[var(--foreground)]">
                        {l.location.service_radius_km ? `${l.location.service_radius_km} km` : "–"}
                      </span>
                    </div>
                  </>
                )}
                <Link href={`/farmer/listings/${l.id}`} className="btn btn-outline btn-sm w-full mt-2">
                  {t.common.open}
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        meta={listingsRes.meta}
        basePath="/farmer/listings"
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />

      <AddListingDialog categories={categories} cities={cities} defaultRegion={user.region} sales={sales} trigger="fab" />
    </div>
  );
}
