import { AiBanner } from "@/components/AiBanner";
import { BannerCarousel } from "@/components/BannerCarousel";
import { AuctionsStrip } from "@/components/AuctionsStrip";
import { WeatherStrip } from "@/components/WeatherStrip";
import { listBanners, listCategories, searchListings, pickArray, type ListingSearch } from "@/lib/services";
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
  // Existing deep links say ?type=rental; they mean the Texnika shelf.
  const initialSegment =
    sp.type === "rental" || sp.type === "machinery" ? "machinery"
    : sp.type === "service" || sp.type === "services" ? "services"
    : sp.type === "goods" || sp.type === "supplies" ? "supplies"
    : null;

  const homeLat = user.home_lat != null ? Number(user.home_lat) : null;
  const homeLng = user.home_lng != null ? Number(user.home_lng) : null;
  const hasHome = homeLat != null && homeLng != null;
  const canOrder = !user.roles.includes("admin");

  const initialSearch: ListingSearch = { per_page: MARKET_PAGE_SIZE };
  if (initialSegment) initialSearch.segment = initialSegment;
  if (hasHome) {
    initialSearch.lat = homeLat;
    initialSearch.lng = homeLng;
    initialSearch.radius_km = 50;
  }
  const [categories, listingsRes, banners] = await Promise.all([
    listCategories(),
    searchListings(initialSearch),
    // Best-effort: the promo strip is decoration, never a reason to fail the page.
    listBanners().catch(() => []),
  ]);

  return (
    <MarketplaceBrowser
      categories={categories}
      listings={pickArray(listingsRes)}
      initialMeta={listingsRes.meta}
      homeLat={homeLat}
      homeLng={homeLng}
      canOrder={canOrder}
      initialSegment={initialSegment}
      aiBanner={
        <div className="space-y-3">
          <BannerCarousel banners={banners} />
          <AiBanner href="/ai?new=1" blurb={t.home.aiSubtitle} />
          <WeatherStrip />
          <AuctionsStrip />
        </div>
      }
    />
  );
}
