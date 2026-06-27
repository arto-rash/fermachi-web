import { PageHeader } from "@/components/AppShell";
import { fmtMoney } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminGetListing } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { ListingReview } from "./ListingReview";

export const dynamic = "force-dynamic";

export default async function AdminListingReviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const { id } = await params;
  const [t, locale, listing] = await Promise.all([getT(), getLocale(), adminGetListing(Number(id))]);

  return (
    <div>
      <PageHeader title={listing.title} subtitle={listing.provider?.name ?? undefined} />
      <ListingReview
        listing={listing}
        priceText={listing.price != null ? fmtMoney(listing.price, listing.currency, locale) : "–"}
        categoryText={listing.category?.name ?? listing.type}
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
        }}
      />
    </div>
  );
}
