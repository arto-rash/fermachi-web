import { HistoryCard } from "@/components/admin/HistoryCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Chevron } from "@/components/ui";
import { getAuction, getProviderListing } from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireRole } from "@/lib/session";
import { getT } from "@/lib/locale";
import { LotEditor } from "./LotEditor";

export const dynamic = "force-dynamic";

export default async function AdminLotEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("admin");
  const { id } = await params;
  const t = await getT();

  let auction;
  try {
    auction = await getAuction(Number(id));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }
  if (!auction.listing) notFound();

  // The lot's own payload carries the photos and the originals; the auction
  // summary carries only what a bidder sees.
  const listing = await getProviderListing(auction.listing.id);

  return (
    <div>
      <div className="mb-2 text-sm text-[var(--muted)]">
        <Link href="/admin/auctions" className="inline-flex items-center gap-1 hover:text-[var(--foreground)]">
          <Chevron dir="left" size={13} /> {t.nav.adminAuctions}
        </Link>
      </div>
      <PageHeader title={t.auction.form.editTitle} subtitle={t.auction.form.editSubtitle} />
      <LotEditor
        auctionId={auction.id}
        listing={listing}
        // Bidders bid on what they saw, so one bid freezes the lot for
        // everyone. Until then staff may still correct it.
        frozen={auction.bid_count > 0}
      />
      {/* Staff edits are logged against the listing behind the lot. */}
      <div className="mt-6">
        <HistoryCard subjectType="listing" subjectId={auction.listing.id} />
      </div>
    </div>
  );
}
