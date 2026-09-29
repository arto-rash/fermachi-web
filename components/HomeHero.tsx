import type { ReactNode } from "react";
import type { Banner } from "@/lib/api-types";
import { BannerCarousel } from "@/components/BannerCarousel";

/**
 * The top of the marketplace. On a laptop the promo carousel sits at its own
 * locked shape, sized from a row height that grows with the screen (see
 * `.home-hero` in globals.css), and the side cards (FermachiAI, weather,
 * auctions) take the rest of the row as equal tiles matching its height. No
 * letterboxing, no cropping. Below `lg`, or with no banners, everything stacks.
 */
export function HomeHero({ banners, children }: { banners: Banner[]; children: ReactNode }) {
  if (banners.length === 0) return <div className="space-y-3">{children}</div>;
  return (
    <div className="home-hero">
      <BannerCarousel banners={banners} className="home-hero-banner" />
      {/* Equal rows that fill the banner's height: the cards grow a little
          rather than leaving gaps between them. */}
      <div className="grid gap-3 lg:auto-rows-fr">{children}</div>
    </div>
  );
}
