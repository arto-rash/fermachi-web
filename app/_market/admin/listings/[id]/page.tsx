import { HistoryCard } from "@/components/admin/HistoryCard";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { ApiError } from "@/lib/api";
import { fmtMoney } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminGetListing } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { ListingReview } from "./ListingReview";
// HƏRRAC (disabled): import { AuctionRunsCard } from "./AuctionRunsCard";

export const dynamic = "force-dynamic";

export default async function AdminListingReviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const { id } = await params;
  const [t, locale] = await Promise.all([getT(), getLocale()]);

  // An id that never existed is a 404, not a crash. Anything else still throws
  // and is caught by the route's error boundary.
  let listing;
  try {
    listing = await adminGetListing(Number(id));
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  // The seller withdrew it after we sent the "awaiting approval" notification.
  // Show what was submitted, but nothing to act on — approving a deleted
  // listing would resurrect it into the marketplace.
  if (listing.deleted_at) {
    return (
      <div>
        <PageHeader title={listing.title} subtitle={listing.provider?.name ?? undefined} />
        <div className="rounded-xl border border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-[var(--amber-soft)] p-4 text-sm text-[var(--amber)]">
          <p className="font-medium">{t.moderation.withdrawn}</p>
          <p className="mt-1 text-xs">
            {t.moderation.withdrawnAt}: {new Date(listing.deleted_at).toLocaleString(locale)}
          </p>
        </div>
        <div className="mt-6">
          <HistoryCard subjectType="listing" subjectId={listing.id} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={listing.title} subtitle={listing.provider?.name ?? undefined} />
      <ListingReview
        listing={listing}
        priceText={listing.price != null ? fmtMoney(listing.price, listing.currency, locale) : "–"}
        categoryText={listing.category?.name ?? listing.type}
        auctionRows={
          listing.sale_mode === "auction" && listing.auction
            ? [
                { label: t.auction.form.startingPrice, value: fmtMoney(listing.auction.starting_price, listing.currency, locale) },
                {
                  label: t.auction.form.reservePrice,
                  value:
                    listing.auction.reserve_price != null
                      ? fmtMoney(listing.auction.reserve_price, listing.currency, locale)
                      : "–",
                },
                { label: t.auction.form.duration, value: t.auction.form.days(listing.auction.duration_days) },
                {
                  label: t.auction.form.scheduledStart,
                  value: listing.auction.scheduled_start_at
                    ? new Date(listing.auction.scheduled_start_at).toLocaleString(locale)
                    : "–",
                },
                {
                  label: t.auction.attemptsTitle,
                  value: t.auction.attempts(
                    listing.auction_runs_used ?? 0,
                    listing.auction_runs_allowed ?? 3,
                  ),
                },
              ]
            : undefined
        }
        auctionTitle={t.moderation.auctionParams}
        auctionNote={t.moderation.auctionStartsOnApprove}
        labels={{
          photos: t.moderation.photos,
          photosHint: t.moderation.photosHint,
          removed: t.moderation.removed,
          details: t.moderation.details,
          seller: t.moderation.seller,
          category: t.moderation.category,
          price: t.moderation.price,
          message: t.moderation.message,
          messagePlaceholder: t.moderation.messagePlaceholder,
          photosReason: t.moderation.photosReason,
          photosReasonPlaceholder: t.moderation.photosReasonPlaceholder,
          needPhotosReason: t.moderation.needPhotosReason,
          needRejectMessage: t.moderation.needRejectMessage,
          approve: t.moderation.approve,
          reject: t.moderation.reject,
          approveNext: t.moderation.approveNext,
          rejectNext: t.moderation.rejectNext,
          position: listing.queue ? t.moderation.position(listing.queue.position, listing.queue.total) : "",
          prev: t.pagination.prev,
          next: t.pagination.next,
          shortcuts: t.moderation.shortcuts,
        }}
      />
      {/* HƏRRAC (disabled): the run-limit editor; its endpoint is off.
      {listing.sale_mode === "auction" && (
        <AuctionRunsCard
          listingId={listing.id}
          used={listing.auction_runs_used ?? 0}
          allowed={listing.auction_runs_allowed ?? 3}
          labels={{
            title: t.auction.attemptsTitle,
            hint: t.auction.attemptsHint,
            allowed: t.auction.grantRuns,
            save: t.auction.grantSave,
            reset: t.auction.grantReset,
            used: t.auction.attempts(listing.auction_runs_used ?? 0, listing.auction_runs_allowed ?? 3),
          }}
        />
      )}
      */}
      <div className="mt-6">
        <HistoryCard subjectType="listing" subjectId={listing.id} />
      </div>
    </div>
  );
}
