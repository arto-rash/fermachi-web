import type { ReactNode } from "react";
import type { Banner } from "@/lib/api-types";
import { BannerCarousel } from "@/components/BannerCarousel";

/**
 * The top of the marketplace. On a laptop the promo carousel sits at its own
 * locked shape, sized from a row height that grows with the screen (see
 * `.home-hero` in globals.css), and the side cards (FermachiAI, weather,
 * auctions) take the rest of the row and spread to the banner's height. No
 * letterboxing, no cropping. Below `lg`, or with no banners, everything stacks.
 */
export function HomeHero({ banners, children }: { banners: Banner[]; children: ReactNode }) {
  if (banners.length === 0) return <div className="space-y-3">{children}</div>;
  return (
    <div className="home-hero">
      <BannerCarousel banners={banners} className="home-hero-banner" />
      <div className="flex flex-col gap-3 lg:justify-between">{children}</div>
    </div>
  );
}
