import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Avatar, Card, CardHeader, Chevron } from "@/components/ui";
import { ConditionReport } from "@/components/ConditionReport";
import { LotGradeBadge } from "@/components/LotGradeBadge";
import { GuestBar } from "@/components/GuestBar";
import { ApiError, getToken } from "@/lib/api";
import { getAuction, listAuctionBids } from "@/lib/services";
import { abs } from "@/lib/site";
import type { Auction } from "@/lib/api-types";
import { getCurrentUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { tAttribute, tLotGradeHint, tService } from "@/lib/i18n";
import { AuctionLive } from "./AuctionLive";

export const dynamic = "force-dynamic";

/** A lot names itself, so a search result says which machine it is. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  let auction: Auction;
  try {
    auction = await getAuction(Number(id));
  } catch {
    return { title: "–", robots: { index: false, follow: false } };
  }

  const listing = auction.listing;
  const title = listing?.title ?? `Lot #${auction.id}`;
  const description = listing?.description?.trim()
    ? listing.description.trim().slice(0, 180)
    : [title, listing?.category?.name].filter(Boolean).join(" · ");

  return {
    title,
    description,
    alternates: { canonical: `/auctions/${auction.id}` },
    // A draft is not public yet, and a lot that never sold is not worth a
    // search result once its page says so.
    robots: auction.status === "draft" ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      title,
      description,
      url: abs(`/auctions/${auction.id}`),
      images: listing?.photo_url ? [{ url: listing.photo_url }] : undefined,
    },
  };
}

/** One lot: what is being sold on the left, the live bidding on the right. */
export default async function AuctionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const t = await getT();
  const { id } = await params;

  let auction;
  let bids;
  try {
    [auction, bids] = await Promise.all([getAuction(Number(id)), listAuctionBids(Number(id), 1)]);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  const listing = auction.listing;
  const isGuest = !user;
  const isAdmin = !!user?.roles.includes("admin");
  const token = isGuest ? null : await getToken();
  const photos = listing?.photos?.length ? listing.photos : listing?.photo_url ? [listing.photo_url] : [];
  // The machine data and the condition report have their own panel; what is
  // left over is shown as plain specs.
  const REPORTED = new Set(["make", "model", "year", "hours", "serial_number", "maintenance_history", "condition"]);
  const attrEntries = Object.entries(listing?.attributes ?? {}).filter(([k]) => !REPORTED.has(k));

  return (
    <div>
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/auctions" className="inline-flex items-center gap-1 hover:text-[var(--foreground)]">
          <Chevron dir="left" size={13} /> {t.auction.title}
        </Link>
      </div>
      <PageHeader
        title={listing?.title ?? `${t.auction.lot} #${auction.id}`}
        subtitle={
          listing?.category_path?.length
            ? listing.category_path.map((n) => tService(t, n.slug, n.name)).join(" › ")
            : listing?.category
              ? tService(t, listing.category.slug, listing.category.name)
              : t.auction.title
        }
      />
      {isGuest && <GuestBar next={`/auctions/${auction.id}`} reason="bid" />}

      {/* What the lot is: a machine, a donor for parts, or metal by weight.
          Three different buyers, so it is said before anything else. */}
      {listing?.lot_grade && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <LotGradeBadge grade={listing.lot_grade} />
          <span className="text-sm text-[var(--muted)]">{tLotGradeHint(t, listing.lot_grade)}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_380px] gap-4">
        <div className="space-y-4">
          {photos.length > 0 && (
            <Card className="overflow-hidden p-0">
              {photos.length === 1 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photos[0]} alt={listing?.title ?? ""} className="w-full h-80 object-contain bg-[var(--background)]" />
              ) : (
                <div className="grid grid-cols-2 gap-1">
                  {photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt={listing?.title ?? ""} className="h-44 w-full object-contain bg-[var(--background)]" />
                  ))}
                </div>
              )}
            </Card>
          )}

          {listing?.video_url && (
            <Card className="overflow-hidden p-0">
              <video src={listing.video_url} controls playsInline preload="metadata" className="max-h-[420px] w-full bg-black" />
            </Card>
          )}

          {listing?.description && (
            <Card>
              <CardHeader title={t.listingView.about} />
              <div className="p-5 text-sm whitespace-pre-wrap">{listing.description}</div>
            </Card>
          )}

          <ConditionReport attributes={listing?.attributes ?? {}} />

          <Card>
            <CardHeader title={t.listingView.specs} />
            <dl className="px-5 py-1 divide-y divide-[var(--border)]">
              {listing?.quantity_available != null && (
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-xs uppercase tracking-wide text-[var(--muted)] shrink-0">{t.auction.lot}</dt>
                  <dd className="text-sm font-medium text-right">
                    {listing.quantity_available} {listing.unit ?? ""}
                  </dd>
                </div>
              )}
              {attrEntries.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-xs uppercase tracking-wide text-[var(--muted)] shrink-0">{tAttribute(t, k)}</dt>
                  <dd className="text-sm font-medium text-right">{String(v)}</dd>
                </div>
              ))}
            </dl>
          </Card>

          {listing?.provider && (
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <Avatar name={listing.provider.name} color="#1f6b3a" size={32} src={listing.provider.avatar_url ?? undefined} />
                <div className="text-sm min-w-0">
                  <div className="text-xs text-[var(--muted)]">{t.auction.seller}</div>
                  <div className="font-medium truncate">{listing.provider.name}</div>
                </div>
              </div>
            </Card>
          )}
        </div>

        <AuctionLive
          initial={auction}
          initialBids={bids.data}
          token={token}
          isGuest={isGuest}
          isAdmin={isAdmin}
        />
      </div>
    </div>
  );
}
