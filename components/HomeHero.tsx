import type { ReactNode } from "react";
import type { Banner } from "@/lib/api-types";
import { BannerCarousel } from "@/components/BannerCarousel";

/**
 * The top of the marketplace. On a laptop the promo carousel takes ⅔ of the
 * row at a steady size and the side cards (FermachiAI, weather, auctions)
 * stack in the other ⅓, so a phone-shaped banner is never stretched across
 * the whole page. Below `lg`, or with no banners, everything stacks.
 */
export function HomeHero({ banners, children }: { banners: Banner[]; children: ReactNode }) {
  if (banners.length === 0) return <div className="space-y-3">{children}</div>;
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <BannerCarousel banners={banners} fill />
      <div className="flex flex-col gap-3 lg:justify-between">{children}</div>
    </div>
  );
}
