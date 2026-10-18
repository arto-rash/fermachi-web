import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Icon } from "@/components/ui";
import { BannerStrip } from "@/components/BannerStrip";
import { GuestBar } from "@/components/GuestBar";
import { listBanners, listCategories, searchListings, pickArray, type ListingSearch } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { loginHref } from "@/lib/guest";
import { getT } from "@/lib/locale";
import { MARKET_PAGE_SIZE } from "@/lib/pagination";
import { MarketplaceBrowser } from "./MarketplaceBrowser";

/**
 * Bazar: the marketplace, as in the app's Bazar tab. The promo banners, then
 * everything for sale. Browsing is public: a guest sees the same catalogue,
 * with actions routed through sign-in. (FermachiAI, weather and news live on
 * Əsas, HomeLanding.)
 */
export async function MarketplaceHome({ type, q }: { type?: string; q?: string }) {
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
  const initialQuery = q?.trim() ?? "";
  const initialSearch: ListingSearch = { per_page: MARKET_PAGE_SIZE };
  if (initialSegment) initialSearch.segment = initialSegment;
  if (initialQuery) initialSearch.q = initialQuery;
  const [categories, listingsRes, banners] = await Promise.all([
    listCategories(),
    searchListings(initialSearch),
    // Best-effort: the promo strip is decoration, never a reason to fail the page.
    listBanners().catch(() => []),
  ]);

  return (
    <div>
      <PageHeader title={t.nav.bazar} />
      {isGuest && <GuestBar next="/bazar" />}
      <MarketplaceBrowser
        aiBanner={banners[0] ? <BannerStrip banner={banners[0]} /> : undefined}
        initialQuery={initialQuery}
        requestAction={
          canOrder || isGuest ? (
            <Link href={canOrder ? "/book?request=1" : loginHref("/bazar", "request")} className="btn btn-outline btn-sm">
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
