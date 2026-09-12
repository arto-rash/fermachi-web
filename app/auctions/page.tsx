import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, Chevron, Icon } from "@/components/ui";
import { Countdown } from "@/components/Countdown";
import { GuestBar } from "@/components/GuestBar";
import { listAuctionEvents, listAuctions, listCategories } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { AuctionBrowser } from "./AuctionBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hərrac",
  alternates: { canonical: "/auctions" },
};

/** Hərrac: the public lot catalogue. Browsing is open; bidding needs an account. */
export default async function AuctionsPage() {
  const user = await getCurrentUser();
  const t = await getT();

  const [categories, auctionsRes, salesRes] = await Promise.all([
    listCategories(),
    listAuctions({ status: "live", sort: "ending_soon", per_page: 24 }),
    // Best-effort: the catalogue still stands if the sales call fails.
    listAuctionEvents({ status: "open", per_page: 3 }).catch(() => null),
  ]);
  const sales = salesRes?.data ?? [];

  return (
    <div>
      <PageHeader title={t.auction.title} subtitle={t.auction.subtitle} />
      {!user && <GuestBar next="/auctions" reason="bid" />}

      {/* The dated sales lead: "when is the auction" is the question every
          visitor arrives with, and the countdown answers it before anything
          else on the page. */}
      {sales.length > 0 && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sales.map((sale) => (
            <Link key={sale.id} href={`/auctions/sales/${sale.slug}`} className="block">
              <Card className="card-hover h-full p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Icon name="gavel" size={16} className="text-[var(--primary)]" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--primary)]">
                    {sale.status === "live" ? t.auction.saleOpen : t.auction.upcomingSale}
                  </span>
                </div>
                <div className="font-semibold leading-snug line-clamp-2">{sale.title}</div>
                {sale.location && <div className="text-xs text-[var(--muted)]">{sale.location}</div>}
                <div className="flex items-end justify-between gap-2 pt-1">
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {sale.status === "scheduled" ? t.auction.saleStartsIn : t.auction.saleEndsIn}
                    </div>
                    <Countdown
                      to={sale.status === "scheduled" ? sale.starts_at : sale.ends_at}
                      serverNow={sale.server_time}
                      initialSecondsLeft={
                        sale.status === "scheduled" ? sale.seconds_until_start : sale.seconds_until_end
                      }
                      className="text-lg font-bold"
                    />
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)]">
                    {sale.lot_count != null ? t.auction.saleLots(sale.lot_count) : t.auction.viewLots}
                    <Chevron dir="right" size={13} />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
      <AuctionBrowser
        categories={categories}
        auctions={auctionsRes.data}
        initialMeta={auctionsRes.meta}
      />
    </div>
  );
}
