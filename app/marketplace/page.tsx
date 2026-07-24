import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { listCategories, searchListings, pickArray, type ListingSearch } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { MARKET_PAGE_SIZE } from "@/lib/pagination";
import { MarketplaceBrowser } from "./MarketplaceBrowser";

export const dynamic = "force-dynamic";

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const user = await requireUser();
  const t = await getT();
  const { type } = await searchParams;
  const initialType = type === "rental" || type === "service" || type === "goods" ? type : null;

  const homeLat = user.home_lat != null ? Number(user.home_lat) : null;
  const homeLng = user.home_lng != null ? Number(user.home_lng) : null;
  const hasHome = homeLat != null && homeLng != null;
  const canOrder = !user.roles.includes("admin");

  // Fetch page 1 matching the browser's initial filter state (type from the
  // deep-link, near-me on when the member has a home location), so the client
  // renders instantly without an extra round-trip on mount.
  const initialSearch: ListingSearch = { per_page: MARKET_PAGE_SIZE };
  if (initialType) initialSearch.type = initialType;
  if (hasHome) {
    initialSearch.lat = homeLat;
    initialSearch.lng = homeLng;
    initialSearch.radius_km = 50;
  }
  const [categories, listingsRes] = await Promise.all([
    listCategories(),
    searchListings(initialSearch),
  ]);

  return (
    <div>
      <PageHeader
        title={t.nav.discover}
        subtitle={t.discover.searchPlaceholder}
        actions={
          canOrder ? (
            <Link href="/farmer/book?request=1" className="btn btn-outline btn-sm">
              {t.request.tabRequest}
            </Link>
          ) : undefined
        }
      />
      <MarketplaceBrowser
        categories={categories}
        listings={pickArray(listingsRes)}
        initialMeta={listingsRes.meta}
        homeLat={homeLat}
        homeLng={homeLng}
        canOrder={!user.roles.includes("admin")}
        initialType={initialType}
      />
    </div>
  );
}
