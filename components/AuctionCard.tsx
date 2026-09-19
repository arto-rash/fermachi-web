"use client";

import { useRouter } from "next/navigation";
import { useT, useLocale } from "./LocaleProvider";
import { Badge } from "./ui";
import { LotGradeBadge } from "./LotGradeBadge";
import { Countdown } from "./Countdown";
import { fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { Auction } from "@/lib/api-types";

const STATUS_TONE: Record<Auction["status"], "green" | "amber" | "red" | "blue" | "gray"> = {
  draft: "gray",
  scheduled: "blue",
  live: "green",
  sold: "green",
  reserve_not_met: "amber",
  unsold: "gray",
  cancelled: "red",
  unpaid: "red",
};

/**
 * A lot in the auction grid: photo, category, title, the price that matters
 * (current bid, or the starting price while nobody has bid) and how long is
 * left. Live lots count down; everything else shows its outcome.
 */
export function AuctionCard({ auction, href }: { auction: Auction; href: string }) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const listing = auction.listing;
  const live = auction.status === "live";
  const price = auction.current_price ?? auction.starting_price;

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => router.push(href)}
      onKeyDown={(e) => {
        if (e.key === "Enter") router.push(href);
      }}
      className="card card-hover text-left flex flex-col overflow-hidden w-full cursor-pointer"
    >
      <div className="relative h-40 w-full shrink-0 bg-[var(--background)]">
        {listing?.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.photo_url} alt={listing.title} className="h-full w-full object-contain" />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-xs text-[var(--muted)]">{t.card.noPhoto}</div>
        )}
        {/* One wrapping row rather than two corners pinned independently: a
            two-column phone card is narrower than "Gedir" plus a grade like
            "İşlək / təmir olunan", and pinned corners simply overlapped. Here
            the grade drops to a second line instead, still whole. */}
        <div className="absolute inset-x-2.5 top-2.5 flex flex-wrap items-start justify-between gap-1.5">
          <div className="flex flex-wrap gap-1.5">
            {/* No "Gedir" badge: the live tab is the default and every card in
                it said the same word. A lot that is NOT running still says so,
                because that is the part worth reading. */}
            {!live && <Badge tone={STATUS_TONE[auction.status]}>{t.auction.status[auction.status]}</Badge>}
            {auction.is_extended && live && <Badge tone="amber">{t.auction.extended}</Badge>}
          </div>
          <div className="flex flex-wrap items-start gap-1.5">
            {auction.am_leading && live && <Badge tone="green">{t.auction.youLead}</Badge>}
            {listing?.lot_grade && <LotGradeBadge grade={listing.lot_grade} />}
          </div>
        </div>
      </div>

      <div className="p-3.5 flex flex-col gap-1.5 flex-1">
        <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--primary)] truncate h-4">
          {listing?.category ? tService(t, listing.category.slug, listing.category.name) : t.auction.title}
        </div>
        <div className="font-semibold leading-snug line-clamp-2 h-[2.6rem] text-[15px]">{listing?.title ?? `#${auction.id}`}</div>
        <div className="text-xs text-[var(--muted)] truncate h-4">
          {auction.lot_number ? `${t.auction.lotNumber(auction.lot_number)} · ` : ""}
          {auction.bid_count > 0 ? t.auction.bids(auction.bid_count) : t.auction.noBidsYet}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--muted)]">
              {auction.current_price != null ? t.auction.currentBid : t.auction.startingPrice}
            </div>
            <div className="text-[17px] font-bold text-[var(--primary)] truncate">
              {fmtMoney(price, auction.currency, locale)}
            </div>
            {/* Still takeable today, which is the whole point of the price. */}
            {auction.can_buy_now && (
              <div className="text-[11px] text-[var(--muted)] truncate">
                {t.auction.buyNow}: {fmtMoney(auction.buy_now_price, auction.currency, locale)}
              </div>
            )}
          </div>
          <div className="text-right text-xs shrink-0">
            {live ? (
              <>
                <div className="text-[11px] text-[var(--muted)]">{t.auction.endsIn}</div>
                <Countdown
                  to={auction.ends_at}
                  serverNow={auction.server_time}
                  initialSecondsLeft={auction.seconds_left}
                  compact
                  className="font-semibold"
                />
              </>
            ) : auction.status === "scheduled" ? (
              <>
                <div className="text-[11px] text-[var(--muted)]">{t.auction.startsIn}</div>
                <Countdown to={auction.starts_at} serverNow={auction.server_time} compact className="font-semibold" />
              </>
            ) : auction.hammer_price != null ? (
              <>
                <div className="text-[11px] text-[var(--muted)]">{t.auction.hammer}</div>
                <div className="font-semibold">{fmtMoney(auction.hammer_price, auction.currency, locale)}</div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
