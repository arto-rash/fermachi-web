import type { Metadata } from "next";
import { PageHeader } from "@/components/AppShell";
import { SaleCard } from "@/components/SaleCard";
import { GuestBar } from "@/components/GuestBar";
import { listAuctionEvents, listAuctions, listCategories } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { AuctionBrowser } from "./AuctionBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hərrac",
  alternates: { canonical: "/auctions" },
};

/** Hərrac: the public lot catalogue. Browsing is open; bidding needs an account. */
export default async function AuctionsPage() {
  const user = await getCurrentUser();
  const [t, locale] = await Promise.all([getT(), getLocale()]);

  const [categories, auctionsRes, salesRes] = await Promise.all([
    listCategories(),
    listAuctions({ status: "live", sort: "ending_soon", per_page: 24 }),
    // Best-effort: the catalogue still stands if the sales call fails.
    listAuctionEvents({ status: "open", per_page: 5 }).catch(() => null),
  ]);
  const sales = salesRes?.data ?? [];

  return (
    <div>
      <PageHeader title={t.auction.title} />
      {!user && <GuestBar next="/auctions" reason="bid" />}

      {/* The dated sales lead: "when is the auction" is the first question.
          One sale spans the row as a strip; several sit two to a row. */}
      {sales.length > 0 && (
        <div className={`mb-4 grid gap-3 ${sales.length > 1 ? "min-[600px]:grid-cols-2" : ""}`}>
          {sales.map((sale) => (
            <SaleCard key={sale.id} sale={sale} t={t} locale={locale} />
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
