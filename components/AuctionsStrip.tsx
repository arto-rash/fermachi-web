import { HomeCard } from "@/components/HomeCard";
import { getT } from "@/lib/locale";
import { listAuctions } from "@/lib/services";

/**
 * How many lots are live now, and a tap to see them (the app's AuctionBanner).
 * Best-effort: without the count it still renders, with the subtitle instead.
 */
export async function AuctionsStrip() {
  const t = await getT();
  const total = await listAuctions({ status: "live", per_page: 1 })
    .then((r) => r.meta.total)
    .catch(() => null);
  return (
    <HomeCard
      href="/auctions"
      icon="gavel"
      title={t.auction.title}
      subtitle={total != null && total > 0 ? t.auction.liveCount(total) : t.auction.subtitle}
    />
  );
}
