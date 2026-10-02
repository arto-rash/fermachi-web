import type { ReactNode } from "react";
import type { Banner } from "@/lib/api-types";
import { BannerCarousel } from "@/components/BannerCarousel";

/**
 * The top of Home, as in the app: the promo carousel, then the cards
 * (FermachiAI, weather, auctions, news).
 * - Phone: everything stacks.
 * - Tablet width: the banner spans the column and the cards sit two by two.
 * - Laptop: the carousel across the column (two slides side by side, or one
 *   full-width slide when there is only one, see BannerCarousel), then the
 *   cards in one row of equal columns.
 * Sized off the column (container queries), not the window.
 */
export function HomeHero({ banners, children }: { banners: Banner[]; children: ReactNode }) {
  return (
    <div className="home-hero @container">
      <div className="grid gap-3 @min-[900px]:gap-4">
        {banners.length > 0 && <BannerCarousel banners={banners} />}
        {/* As many equal columns as there are cards on a laptop (a guest has
            no weather card: three wide cards, no hole); two by two on a
            tablet, where a lone last card takes the whole row. */}
        <div className="grid auto-rows-fr gap-3 @min-[560px]:grid-cols-2 @min-[560px]:[&>:last-child:nth-child(odd)]:col-span-2 @min-[900px]:grid-cols-none @min-[900px]:grid-flow-col @min-[900px]:auto-cols-fr @min-[900px]:[&>:last-child:nth-child(odd)]:col-span-1">
          {children}
        </div>
      </div>
    </div>
  );
}
