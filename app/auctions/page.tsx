import { PageHeader } from "@/components/AppShell";
import { GuestBar } from "@/components/GuestBar";
import { listAuctions, listCategories } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { AuctionBrowser } from "./AuctionBrowser";

export const dynamic = "force-dynamic";

/** Hərrac: the public lot catalogue. Browsing is open; bidding needs an account. */
export default async function AuctionsPage() {
  const user = await getCurrentUser();
  const t = await getT();

  const [categories, auctionsRes] = await Promise.all([
    listCategories(),
    listAuctions({ status: "live", sort: "ending_soon", per_page: 24 }),
  ]);

  return (
    <div>
      <PageHeader title={t.auction.title} subtitle={t.auction.subtitle} />
      {!user && <GuestBar next="/auctions" reason="bid" />}
      <AuctionBrowser
        categories={categories}
        auctions={auctionsRes.data}
        initialMeta={auctionsRes.meta}
      />
    </div>
  );
}
