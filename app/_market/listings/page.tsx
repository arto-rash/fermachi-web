import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Card, Empty } from "@/components/ui";
import { ListingCard } from "@/components/ListingCard";
import { WorkTabs } from "@/components/WorkTabs";
import { /* HƏRRAC (disabled): listAuctionEvents, */ listCategories, listCities, listProviderListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { AddListingDialog } from "./AddTractorDialog";

export const dynamic = "force-dynamic";

export default async function ListingsList({ searchParams }: { searchParams: Promise<{ page?: string; new?: string }> }) {
  const user = await requireUser();
  const { page: pageParam, new: openNew } = await searchParams;
  const page = toPage(pageParam);
  const [t, listingsRes, categories, /* HƏRRAC (disabled): salesRes, */ cities] = await Promise.all([
    getT(),
    listProviderListings({ page, per_page: PAGE_SIZE }),
    listCategories(),
    // Sales a lot can be filed into. Best-effort: the form still works
    // without them, the lot just runs on its own clock.
    // HƏRRAC (disabled): restore listAuctionEvents({ status: "open", per_page: 20 }).catch(() => null),
    // Best-effort too: without it the form simply skips the city field.
    listCities().catch(() => []),
  ]);
  // HƏRRAC (disabled): no sales to file a lot into; restore `salesRes?.data ?? []`.
  const sales: never[] = [];
  const listings = pickArray(listingsRes);

  return (
    /* Room for the FAB so it never sits on top of the last card. */
    <div className="pb-16 lg:pb-0">
      <PageHeader
        title={t.nav.myWork}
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
      <WorkTabs user={user} active="listings" />

      {listings.length === 0 ? (
        <Card className="p-4">
          <Empty
            icon="tag"
            hint={t.owner.fleet.noFleetHint}
            action={<AddListingDialog categories={categories} cities={cities} defaultRegion={user.region} sales={sales} />}
          />
        </Card>
      ) : (
        // The marketplace grid and card, plus the owner's status/moderation badges.
        <div className="grid grid-cols-2 gap-3 min-[600px]:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={l} href={`/listings/${l.id}`} ownerBadges />
          ))}
        </div>
      )}

      <Pagination
        meta={listingsRes.meta}
        basePath="/listings"
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />

      <AddListingDialog
        categories={categories}
        cities={cities}
        defaultRegion={user.region}
        sales={sales}
        trigger="fab"
        defaultOpen={openNew === "1"}
      />
    </div>
  );
}
