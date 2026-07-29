import { AiBanner } from "@/components/AiBanner";
import { listCategories, searchListings, pickArray, type ListingSearch } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { MARKET_PAGE_SIZE } from "@/lib/pagination";
import { MarketplaceBrowser } from "@/app/marketplace/MarketplaceBrowser";

export const dynamic = "force-dynamic";

/**
 * Home ("Əsas") is the marketplace, exactly as in the app: FermachiAI on top,
 * then everything for sale. A farmer opens Fermachi to find machinery or to
 * ask a question, so the first screen answers both instead of being a
 * dashboard they scroll past. The services that used to live here are one tap
 * away in the "+" sheet, and in the sidebar on a laptop.
 */
export default async function MemberHome({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const [user, t, sp] = await Promise.all([requireUser(), getT(), searchParams]);
  const initialType =
    sp.type === "rental" || sp.type === "service" || sp.type === "goods" ? sp.type : null;

  const homeLat = user.home_lat != null ? Number(user.home_lat) : null;
  const homeLng = user.home_lng != null ? Number(user.home_lng) : null;
  const hasHome = homeLat != null && homeLng != null;
  const canOrder = !user.roles.includes("admin");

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
    <MarketplaceBrowser
      categories={categories}
      listings={pickArray(listingsRes)}
      initialMeta={listingsRes.meta}
      homeLat={homeLat}
      homeLng={homeLng}
      canOrder={canOrder}
      initialType={initialType}
      aiBanner={<AiBanner href="/ai?new=1" blurb={t.home.aiSubtitle} />}
    />
  );
}
