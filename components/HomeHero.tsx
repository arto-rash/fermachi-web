import type { ReactNode } from "react";
import type { Banner } from "@/lib/api-types";
import { BannerCarousel } from "@/components/BannerCarousel";

/**
 * The top of Home, as in the app: the promo carousel, then the cards
 * (FermachiAI, weather, auctions, news).
 * - Phone: everything stacks.
 * - Tablet width: the banner keeps the app's 260px ceiling and the cards sit
 *   two by two.
 * - Laptop: the carousel across the column (two slides side by side, see
 *   BannerCarousel), then the four cards in one row at their natural height.
 * Sized off the column (container queries), not the window.
 */
export function HomeHero({ banners, children }: { banners: Banner[]; children: ReactNode }) {
  return (
    <div className="home-hero @container">
      <div className="grid gap-3 @min-[900px]:gap-4">
        {banners.length > 0 && <BannerCarousel banners={banners} />}
        <div className="grid auto-rows-fr gap-3 @min-[560px]:grid-cols-2 @min-[900px]:grid-cols-4">{children}</div>
      </div>
    </div>
  );
}
