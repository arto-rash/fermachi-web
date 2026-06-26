import { PageHeader } from "@/components/AppShell";
import { listCategories, searchListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { MarketplaceBrowser } from "./MarketplaceBrowser";

export const dynamic = "force-dynamic";

export default async function MarketplacePage() {
  const user = await requireUser();
  const t = await getT();
  const [categories, listingsRes] = await Promise.all([
    listCategories(),
    searchListings({ per_page: 100 }),
  ]);

  const homeLat = user.home_lat != null ? Number(user.home_lat) : null;
  const homeLng = user.home_lng != null ? Number(user.home_lng) : null;

  return (
    <div>
      <PageHeader title={t.nav.discover} subtitle={t.discover.searchPlaceholder} />
      <MarketplaceBrowser
        categories={categories}
        listings={pickArray(listingsRes)}
        homeLat={homeLat}
        homeLng={homeLng}
        canOrder={!user.roles.includes("admin")}
      />
    </div>
  );
}
