"use client";

import { useRouter } from "next/navigation";
import { useT, useLocale } from "./LocaleProvider";
import { Badge } from "./ui";
import { LotGradeBadge } from "./LotGradeBadge";
import { Countdown } from "./Countdown";
import { PhotoPlaceholder, tintFor } from "./ListingCard";
import { sceneFor } from "./placeholder-art";
import { fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { Auction } from "@/lib/api-types";

/**
 * A lot in the auction grid, as in the app (auction_widgets.dart AuctionCard):
 * the grade on the photo, you-lead / extended top-left, the gold buy-now pill,
 * then category, title, bids, and the price with the time left beside it.
 */
export function AuctionCard({ auction, href }: { auction: Auction; href: string }) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const a = auction;
  const l = a.listing;
  const live = a.status === "live";
  const scheduled = a.status === "scheduled";
  const price = a.current_price ?? a.starting_price;
  const cat = l?.category ? tService(t, l.category.slug, l.category.name) : t.auction.title;

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => router.push(href)}
      onKeyDown={(e) => {
        if (e.key === "Enter") router.push(href);
      }}
      className="flex w-full cursor-pointer flex-col overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--card)] text-left transition-transform duration-150 active:scale-[0.97]"
      style={{ boxShadow: "var(--shadow-listing)" }}
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[var(--border-soft)]">
        {l?.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.photo_url} alt={l.title} loading="lazy" className="h-full w-full object-contain" />
        ) : (
          <PhotoPlaceholder tint={tintFor(l?.type ?? "goods")} scene={sceneFor(l?.type, l?.category_path)} label={t.card.noPhoto} />
        )}
        {/* The grade is what a buyer reads first; the status is in the time. */}
        {l?.lot_grade && (
          <span className="absolute right-2 top-2">
            <LotGradeBadge grade={l.lot_grade} />
          </span>
        )}
        {live && (a.am_leading || a.is_extended) && (
          <span className="absolute left-2 top-2 flex flex-col items-start gap-1">
            {a.am_leading && <Badge tone="green">{t.auction.youLead}</Badge>}
            {a.is_extended && <Badge tone="amber">{t.auction.extended}</Badge>}
          </span>
        )}
        {a.can_buy_now && (
          <span className="absolute bottom-2 left-2 max-w-[calc(100%-16px)] truncate rounded-full bg-[var(--accent)] px-2 py-[3px] text-[11px] font-bold text-[var(--on-accent)]">
            {t.auction.buyNow} · {fmtMoney(a.buy_now_price, a.currency, locale)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-2">
        <div className="truncate text-[10px] font-bold uppercase leading-[14px] tracking-[0.4px] text-[var(--primary)]">
          {cat.toLocaleUpperCase(locale)}
        </div>
        <div className="mt-[3px] line-clamp-2 text-[13px] font-bold leading-[1.3]">
          {l?.title ?? `${t.auction.lot} #${a.id}`}
        </div>
        <div className="mt-auto truncate pt-2 text-[11px] text-[var(--muted)]">
          {a.bid_count > 0 ? t.auction.bids(a.bid_count) : t.auction.noBidsYet}
        </div>
        <div className="mt-1 flex items-end gap-1.5">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] text-[var(--muted)]">
              {a.current_price != null ? t.auction.currentBid : t.auction.startingPrice}
            </div>
            <div className="truncate text-base font-extrabold text-[var(--primary)]">
              {fmtMoney(price, a.currency, locale)}
            </div>
          </div>
          {live || scheduled ? (
            <div className="shrink-0 text-right">
              <div className="flex items-center justify-end gap-1 text-[11px] text-[var(--muted)]">
                {live && <span className="live-dot h-[7px] w-[7px] rounded-full bg-[var(--danger)]" />}
                {live ? t.auction.endsIn : t.auction.startsIn}
              </div>
              <Countdown
                to={live ? a.ends_at : a.starts_at}
                serverNow={a.server_time}
                initialSecondsLeft={live ? a.seconds_left : undefined}
                compact
                className="text-[13px] font-extrabold"
              />
            </div>
          ) : (
            <span className="shrink-0 text-[13px] font-bold text-[var(--muted)]">{t.auction.ended}</span>
          )}
        </div>
      </div>
    </div>
  );
}
