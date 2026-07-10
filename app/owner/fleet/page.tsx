import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Card, Badge, StatusBadge } from "@/components/ui";
import { listCategories, listProviderListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney } from "@/lib/format";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { tBillingUnit, tListingType } from "@/lib/i18n";
import { AddListingDialog } from "./AddTractorDialog";
import { VerifyGate } from "@/components/VerifyGate";

export const dynamic = "force-dynamic";

export default async function ListingsList({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, locale, listingsRes, categories] = await Promise.all([
    getT(),
    getLocale(),
    listProviderListings({ page, per_page: PAGE_SIZE }),
    listCategories(),
  ]);
  const listings = pickArray(listingsRes);

  // Selling is gated on a confirmed email (the API rejects publishing too).
  if (user.email_verified === false) {
    return (
      <div>
        <PageHeader title={t.owner.fleet.title} subtitle={`${listingsRes.meta.total}`} />
        <VerifyGate email={user.email} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={t.owner.fleet.title}
        subtitle={`${listingsRes.meta.total}`}
        actions={<AddListingDialog categories={categories} />}
      />

      {listings.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-sm text-[var(--muted)] mb-4">{t.owner.fleet.noFleetHint}</p>
          <AddListingDialog categories={categories} />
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
                    className="absolute inset-0 h-full w-full object-cover"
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
                <Link href={`/owner/fleet/${l.id}`} className="btn btn-outline btn-sm w-full mt-2">
                  {t.common.open}
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        meta={listingsRes.meta}
        basePath="/owner/fleet"
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}
