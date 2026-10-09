import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Icon } from "@/components/ui";
import { AiBanner } from "@/components/AiBanner";
// HƏRRAC (disabled): import { AuctionsStrip } from "@/components/AuctionsStrip";
import { NewsStrip } from "@/components/NewsStrip";
import { WeatherStrip } from "@/components/WeatherStrip";
import { HomeHero } from "@/components/HomeHero";
import { GuestBar } from "@/components/GuestBar";
import { listBanners, listCategories, searchListings, pickArray, type ListingSearch } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { loginHref } from "@/lib/guest";
import { getT } from "@/lib/locale";
import { MARKET_PAGE_SIZE } from "@/lib/pagination";
import { MarketplaceBrowser } from "./MarketplaceBrowser";

/**
 * Home ("Əsas"): the marketplace, as in the app. Hero (banners, FermachiAI,
 * weather, auctions, news), then everything for sale. Browsing is public: a
 * guest sees the same catalogue, with actions routed through sign-in.
 */
export async function MarketplaceHome({ type }: { type?: string }) {
  const user = await getCurrentUser();
  const t = await getT();
  // Existing deep links say ?type=rental; they mean the Texnika shelf.
  const initialSegment =
    type === "rental" || type === "machinery" ? "machinery"
    : type === "service" || type === "services" ? "services"
    : type === "goods" || type === "supplies" ? "supplies"
    : null;

  const homeLat = user?.home_lat != null ? Number(user.home_lat) : null;
  const homeLng = user?.home_lng != null ? Number(user.home_lng) : null;
  const isGuest = !user;
  const canOrder = !!user && !user.roles.includes("admin");

  // Fetch page 1 matching the browser's initial filter state (type from the
  // deep-link), so the client renders instantly. "Near me" is resolved from
  // the device's position in the browser, which the server cannot know.
  const initialSearch: ListingSearch = { per_page: MARKET_PAGE_SIZE };
  if (initialSegment) initialSearch.segment = initialSegment;
  const [categories, listingsRes, banners] = await Promise.all([
    listCategories(),
    searchListings(initialSearch),
    // Best-effort: the promo strip is decoration, never a reason to fail the page.
    listBanners().catch(() => []),
  ]);

  return (
    <div>
      <PageHeader title={user?.roles.includes("admin") ? t.nav.discover : t.nav.dashboard} />
      {isGuest && <GuestBar next="/" />}
      <MarketplaceBrowser
        aiBanner={
          <HomeHero banners={banners}>
            <AiBanner
              href={isGuest ? loginHref("/ai", "ai") : "/ai?new=1"}
              blurb={isGuest ? t.guest.aiBlurb : t.home.aiSubtitle}
            />
            {/* The forecast is for the member's own land; a guest has none. */}
            {!isGuest && <WeatherStrip />}
            {/* HƏRRAC (disabled): <AuctionsStrip /> */}
            <NewsStrip />
          </HomeHero>
        }
        requestAction={
          canOrder || isGuest ? (
            <Link href={canOrder ? "/book?request=1" : loginHref("/", "request")} className="btn btn-outline btn-sm">
              <Icon name="megaphone" size={16} />
              {t.request.tabRequest}
            </Link>
          ) : undefined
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
