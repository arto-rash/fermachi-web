import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { AiBanner } from "@/components/AiBanner";
import { AuctionsStrip } from "@/components/AuctionsStrip";
import { WeatherStrip } from "@/components/WeatherStrip";
import { BannerCarousel } from "@/components/BannerCarousel";
import { GuestBar } from "@/components/GuestBar";
import { listBanners, listCategories, searchListings, pickArray, type ListingSearch } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { loginHref } from "@/lib/guest";
import { getT } from "@/lib/locale";
import { MARKET_PAGE_SIZE } from "@/lib/pagination";
import { MarketplaceBrowser } from "./MarketplaceBrowser";

export const dynamic = "force-dynamic";

// Filter chips add ?type=..., which serve the same shelf under a different
// URL. One canonical keeps them from competing with each other.
export const metadata: Metadata = {
  title: "Bazar",
  alternates: { canonical: "/marketplace" },
};

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  // Browsing is public: a guest sees the same catalogue, with actions gated.
  const user = await getCurrentUser();
  const t = await getT();
  const { type } = await searchParams;
  // Existing deep links say ?type=rental; they mean the Texnika shelf.
  const initialSegment =
    type === "rental" || type === "machinery" ? "machinery"
    : type === "service" || type === "services" ? "services"
    : type === "goods" || type === "supplies" ? "supplies"
    : null;

  const homeLat = user?.home_lat != null ? Number(user.home_lat) : null;
  const homeLng = user?.home_lng != null ? Number(user.home_lng) : null;
  const hasHome = homeLat != null && homeLng != null;
  const isGuest = !user;
  const canOrder = !!user && !user.roles.includes("admin");

  // Fetch page 1 matching the browser's initial filter state (type from the
  // deep-link, near-me on when the member has a home location), so the client
  // renders instantly without an extra round-trip on mount.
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
    <div>
      <PageHeader
        title={t.nav.discover}
        subtitle={t.discover.searchPlaceholder}
        actions={
          canOrder ? (
            <Link href="/farmer/book?request=1" className="btn btn-outline btn-sm">
              {t.request.tabRequest}
            </Link>
          ) : isGuest ? (
            <Link href={loginHref("/marketplace", "request")} className="btn btn-outline btn-sm">
              {t.request.tabRequest}
            </Link>
          ) : undefined
        }
      />
      {isGuest && <GuestBar next="/marketplace" />}
      <MarketplaceBrowser
        aiBanner={
          <div className="space-y-3">
            <BannerCarousel banners={banners} />
            {isGuest && <AiBanner href={loginHref("/ai", "ai")} blurb={t.guest.aiBlurb} />}
            {/* The forecast is for the member's own land; a guest has none. */}
            {!isGuest && <WeatherStrip />}
            <AuctionsStrip />
          </div>
        }
        categories={categories}
        listings={pickArray(listingsRes)}
        initialMeta={listingsRes.meta}
        homeLat={homeLat}
        homeLng={homeLng}
        canOrder={canOrder}
        isGuest={isGuest}
        initialSegment={initialSegment}
      />
    </div>
  );
}
