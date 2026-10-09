"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Card, CardHeader } from "@/components/ui";
import { SimaGate } from "@/components/SimaGate";
import { Countdown } from "@/components/Countdown";
import { useLocale, useT } from "@/components/LocaleProvider";
import { celebrate } from "@/lib/celebrate";
import { getEcho } from "@/lib/echo-client";
import { fmtDateTime, fmtMoney, relative } from "@/lib/format";
import { loginHref } from "@/lib/guest";
import type { Auction, AuctionBid, AuctionClosedPayload, BidPlacedPayload } from "@/lib/api-types";
import {
  acceptReserveAction,
  buyNowAction,
  cancelAuctionAction,
  declineReserveAction,
  placeBidAction,
  pollAuction,
  relistAction,
  watchAction,
} from "../actions";

const POLL_MS = 10_000;

/**
 * The live half of a lot page: the price, the clock, the bid box and the
 * anonymised history, plus whatever this viewer is entitled to do (bid, watch,
 * accept a below-reserve bid, relist, pay for what they won).
 *
 * It listens on the lot's public channel so a bid from anyone appears at once,
 * and polls every ten seconds as the fallback for a Reverb outage. The first
 * poll also runs on mount, because Next's client router cache can hand back a
 * page up to 30s old on a back-navigation.
 */
export function AuctionLive({
  initial,
  initialBids,
  token,
  isGuest,
  isAdmin,
}: {
  initial: Auction;
  initialBids: AuctionBid[];
  /** Bearer token for the shared socket; null for a guest (public channel). */
  token: string | null;
  isGuest: boolean;
  isAdmin: boolean;
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const [auction, setAuction] = useState(initial);
  const [bids, setBids] = useState(initialBids);
  // What the viewer typed, or null while they have not touched the box. The
  // shown value falls back to the current minimum, and jumps back up to it the
  // moment a rival bid passes what they had typed.
  const [typed, setTyped] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [showAll, setShowAll] = useState(false);

  const live = auction.status === "live";
  const currency = auction.currency ?? "AZN";
  const wasLeading = useRef(!!initial.am_leading);
  const amount =
    typed !== null && Number(typed) >= auction.min_next_bid ? typed : String(auction.min_next_bid);

  const refresh = useCallback(async () => {
    const res = await pollAuction(auction.id);
    if (!res) return;
    setAuction(res.auction);
    setBids(res.bids);
  }, [auction.id]);

  // Next's client router cache can hand back a page up to 30s old, so read the
  // lot once on mount; then keep it current while it is live. This is also the
  // whole fallback when Reverb is unreachable.
  useEffect(() => {
    const first = setTimeout(() => void refresh(), 0);
    const id = live
      ? setInterval(() => {
          if (!document.hidden) void refresh();
        }, POLL_MS)
      : null;
    return () => {
      clearTimeout(first);
      if (id) clearInterval(id);
    };
  }, [live, refresh]);

  // The lot's own channel is public, so a signed-out visitor watching a close
  // sees every bid land too.
  useEffect(() => {
    const name = `auction.${auction.id}`;
    let echo;
    try {
      echo = getEcho(token);
    } catch {
      return; // no socket: the poll above still keeps the page current
    }
    const channel = echo.channel(name);
    channel.listen(".bid.placed", (e: BidPlacedPayload) => {
      setAuction((prev) => ({
        ...prev,
        status: e.status,
        current_price: e.current_price,
        min_next_bid: e.min_next_bid,
        increment: e.increment,
        bid_count: e.bid_count,
        bidder_count: e.bidder_count,
        ends_at: e.ends_at,
        extension_count: e.extension_count,
        is_extended: e.extension_count > 0,
        reserve_met: e.reserve_met,
        leading_alias_no: e.leading_alias_no,
        server_time: e.server_time,
        // Whoever now leads, it is us only if the alias is ours.
        am_leading: prev.my_alias_no != null && prev.my_alias_no === e.leading_alias_no,
      }));
      setBids((prev) => (prev.some((b) => b.id === e.last_bid.id) ? prev : [e.last_bid, ...prev]));
    });
    channel.listen(".auction.closed", (e: AuctionClosedPayload) => {
      setAuction((prev) => ({ ...prev, status: e.status, hammer_price: e.hammer_price, closed_at: e.closed_at }));
      // The outcome (who won, the order) is server state, so re-read it.
      void refresh();
      router.refresh();
    });
    return () => {
      try {
        echo.leave(name);
      } catch {
        // ignore teardown errors
      }
    };
  }, [auction.id, token, refresh, router]);

  // Taking the lead is worth a small moment; losing it is worth a plain line.
  useEffect(() => {
    if (auction.am_leading && !wasLeading.current) celebrate();
    wasLeading.current = !!auction.am_leading;
  }, [auction.am_leading]);

  function submitBid(e: React.FormEvent) {
    e.preventDefault();
    const max = Number(amount);
    if (!Number.isFinite(max)) return;
    setError(null);
    setNotice(null);
    start(async () => {
      const r = await placeBidAction(auction.id, Math.round(max));
      if (!r.ok) {
        setError(r.message);
        if (r.minNextBid) setTyped(String(r.minNextBid));
        void refresh();
        return;
      }
      setAuction(r.data.auction);
      setNotice(
        r.data.outcome.reason === "tie_lost"
          ? t.auction.tieLost
          : r.data.outcome.reason === "outbid"
            ? t.auction.outbid
            : r.data.outcome.reason === "raised"
              ? t.auction.raised
              : t.auction.youLead,
      );
      void refresh();
    });
  }

  function act(fn: () => Promise<{ ok: true; data: Auction } | { ok: false; message: string }>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setAuction(r.data);
      router.refresh();
    });
  }

  const price = auction.current_price ?? auction.starting_price;
  const quick = [1, 2, 5].map((n) => auction.min_next_bid + auction.increment * (n - 1));
  const visibleBids = showAll ? bids : bids.slice(0, 8);

  return (
    <div className="space-y-4">
      <Card className="p-5 space-y-4 lg:sticky lg:top-4">
        <div className="flex items-center justify-between gap-2">
          {live ? (
            <span className="badge text-white" style={{ background: "var(--primary)" }}>
              ● {t.auction.status.live}
            </span>
          ) : (
            <Badge tone={auction.status === "sold" ? "green" : auction.status === "cancelled" || auction.status === "unpaid" ? "red" : "gray"}>
              {t.auction.status[auction.status]}
            </Badge>
          )}
          {auction.has_reserve && (
            <Badge tone={auction.reserve_met ? "green" : "amber"}>
              {auction.reserve_met ? t.auction.reserveMet : t.auction.reserveNotMet}
            </Badge>
          )}
        </div>

        {/* The sale this lot belongs to: what the countdown is counting to,
            and which turn this lot takes when the room closes. */}
        {auction.event && (
          <Link
            href={`/auctions/sales/${auction.event.slug}`}
            className="block rounded-xl border border-[var(--border)] px-3.5 py-2.5 hover:bg-[var(--border-soft)] transition-colors"
          >
            <div className="text-xs text-[var(--muted)]">
              {auction.lot_number ? t.auction.lotNumber(auction.lot_number) : t.auction.inSale}
            </div>
            <div className="text-sm font-semibold truncate">{auction.event.title}</div>
            {auction.event.location && (
              <div className="text-xs text-[var(--muted)]">{auction.event.location}</div>
            )}
          </Link>
        )}

        <div>
          <div className="text-xs text-[var(--muted)]">
            {auction.current_price != null ? t.auction.currentBid : t.auction.startingPrice}
          </div>
          <div className="text-[28px] leading-none font-bold text-[var(--primary)] mt-1">
            {fmtMoney(price, currency, locale)}
          </div>
          <div className="text-sm text-[var(--muted)] mt-1.5">
            {auction.bid_count > 0
              ? `${t.auction.bids(auction.bid_count)} · ${t.auction.bidders(auction.bidder_count)}`
              : t.auction.noBidsYet}
          </div>
        </div>

        {(live || auction.status === "scheduled") && (
          <div className="rounded-xl bg-[var(--border-soft)] px-4 py-3">
            <div className="text-xs text-[var(--muted)]">{live ? t.auction.endsIn : t.auction.startsIn}</div>
            <Countdown
              to={live ? auction.ends_at : auction.starts_at}
              serverNow={auction.server_time}
              initialSecondsLeft={auction.seconds_left}
              className="text-xl font-bold"
              onZero={() => void refresh()}
            />
            <div className="text-xs text-[var(--muted)] mt-0.5">
              {fmtDateTime(live ? auction.ends_at : auction.starts_at, locale)}
            </div>
            {auction.is_extended && (
              <div className="text-xs text-[var(--accent)] font-semibold mt-1">{t.auction.extended}</div>
            )}
          </div>
        )}

        {/* Where this viewer stands. */}
        {auction.am_leading && live && (
          <div className="rounded-xl bg-[var(--primary-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-dark)]">
            {t.auction.youLead}
          </div>
        )}
        {auction.my_max_bid != null && !auction.am_leading && live && (
          <div className="rounded-xl bg-[var(--amber-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--amber)]">
            {t.auction.outbid}
          </div>
        )}
        {auction.my_max_bid != null && (
          <div className="text-xs text-[var(--muted)]">
            {t.auction.yourMaxIs(fmtMoney(auction.my_max_bid, currency, locale))}
          </div>
        )}

        {/* Buy Now: the way past a two-month wait, while the lot is untouched. */}
        {live && auction.can_buy_now && (
          <div className="rounded-xl border border-[var(--primary)] bg-[var(--primary-soft)] p-3.5 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--primary)]">{t.auction.buyNowPrice}</span>
              <span className="text-lg font-bold text-[var(--primary)]">
                {fmtMoney(auction.buy_now_price, currency, locale)}
              </span>
            </div>
            <p className="text-[11px] text-[var(--muted)]">{t.auction.buyNowHint}</p>
            {isGuest ? (
              <Link
                href={loginHref(`/auctions/${auction.id}`, "bid")}
                className="btn btn-primary btn-sm w-full justify-center"
              >
                {t.auction.buyNow}
              </Link>
            ) : auction.can_buy_now_now ? (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  act(
                    () => buyNowAction(auction.id),
                    t.auction.buyNowConfirm(fmtMoney(auction.buy_now_price, currency, locale)),
                  )
                }
                className="btn btn-primary btn-sm w-full justify-center disabled:opacity-50"
              >
                {pending ? t.common.loading : t.auction.buyNow}
              </button>
            ) : null}
          </div>
        )}

        {/* Identity. A bid is a commitment, so the auction asks for SIMA. */}
        {live && !isGuest && !isAdmin && !auction.is_seller && auction.needs_sima && (
          <SimaGate onVerified={() => void refresh()} />
        )}

        {/* Bidding. */}
        {live && isGuest && (
          <div>
            <Link href={loginHref(`/auctions/${auction.id}`, "bid")} className="btn btn-primary w-full justify-center">
              {t.auction.placeBid}
            </Link>
            <p className="text-xs text-[var(--muted)] mt-2 text-center">{t.auction.bidNeedsAccount}</p>
          </div>
        )}
        {live && !isGuest && isAdmin && (
          <div className="text-xs text-[var(--muted)]">{t.auction.adminBrowseOnly}</div>
        )}
        {live && !isGuest && !isAdmin && auction.is_seller && (
          <div className="text-xs text-[var(--muted)]">{t.auction.sellerCannotBid}</div>
        )}
        {live && auction.can_bid && (
          <form onSubmit={submitBid} className="space-y-2">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">{t.auction.yourMax}</span>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                step={1}
                min={auction.min_next_bid}
                value={amount}
                onChange={(e) => setTyped(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {quick.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setTyped(String(v))}
                  className="btn btn-ghost btn-sm border border-[var(--border)]"
                >
                  {fmtMoney(v, currency, locale)}
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--muted)]">{t.auction.minNext(fmtMoney(auction.min_next_bid, currency, locale))}</p>
            <button type="submit" disabled={pending} className="btn btn-primary w-full justify-center disabled:opacity-50">
              {pending ? t.auction.bidding : t.auction.placeBid}
            </button>
            <p className="text-[11px] text-[var(--muted)]">{t.auction.yourMaxHint}</p>
            <p className="text-[11px] text-[var(--muted)]">{t.auction.bidsFinal}</p>
          </form>
        )}

        {notice && !error && (
          <div className="rounded-xl bg-[var(--primary-soft)] px-3.5 py-2.5 text-sm">{notice}</div>
        )}
        {error && (
          <div className="rounded-xl bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] px-3.5 py-2.5 text-sm text-[var(--red)]">
            {error}
          </div>
        )}

        {/* Watching, while there is still something to watch. */}
        {!isGuest && !auction.is_seller && (live || auction.status === "scheduled") && (
          <button
            type="button"
            disabled={pending}
            onClick={() => act(() => watchAction(auction.id, !auction.is_watching))}
            className={`btn btn-sm w-full justify-center ${auction.is_watching ? "btn-primary" : "btn-outline"}`}
          >
            {auction.is_watching ? `★ ${t.auction.watching}` : `☆ ${t.auction.watch}`}
          </button>
        )}

        {/* Outcome. */}
        {auction.status === "sold" && (
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <div className="text-xs text-[var(--muted)]">{t.auction.hammer}</div>
            <div className="text-xl font-bold">{fmtMoney(auction.hammer_price, currency, locale)}</div>
            {auction.bought_now_at && <Badge tone="green">{t.auction.bought}</Badge>}
            {auction.i_won && <div className="text-sm font-semibold text-[var(--primary)]">{t.auction.won}</div>}
            {auction.is_seller && <div className="text-sm font-semibold">{t.auction.soldTitle}</div>}
            {auction.payment_due_at && (auction.i_won || auction.is_seller) && (
              <div className="text-xs text-[var(--muted)]">
                {t.auction.payBy(fmtDateTime(auction.payment_due_at, locale))}
              </div>
            )}
            {auction.order && (
              <Link href={`/bookings/${auction.order.id}`} className="btn btn-primary w-full justify-center">
                {t.auction.goToOrder}
              </Link>
            )}
            {!auction.i_won && !auction.is_seller && auction.my_max_bid != null && (
              <div className="text-sm text-[var(--muted)]">{t.auction.lost}</div>
            )}
          </div>
        )}

        {/* The seller's call when the reserve was not reached. */}
        {auction.status === "reserve_not_met" && auction.can_accept_reserve && (
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <div className="text-sm font-semibold">{t.auction.sellerDecision}</div>
            {auction.reserve_decision_due_at && (
              <div className="text-xs text-[var(--muted)]">
                {t.auction.decisionUntil(fmtDateTime(auction.reserve_decision_due_at, locale))}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => act(() => acceptReserveAction(auction.id), t.auction.acceptConfirm)}
                className="btn btn-primary flex-1 justify-center disabled:opacity-50"
              >
                {t.auction.acceptTopBid}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => act(() => declineReserveAction(auction.id), t.auction.declineConfirm)}
                className="btn btn-outline disabled:opacity-50"
              >
                {t.auction.declineTopBid}
              </button>
            </div>
          </div>
        )}

        {/* How many times this lot may still go up. Seller and admin only, so
            the field is simply absent for anybody else. */}
        {auction.runs_used != null && auction.runs_allowed != null && (
          <div className="border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
            {t.auction.attempts(auction.runs_used, auction.runs_allowed)}
            {" · "}
            {auction.runs_allowed - auction.runs_used > 0
              ? t.auction.attemptsLeft(auction.runs_allowed - auction.runs_used)
              : t.auction.attemptsNone}
          </div>
        )}

        {/* Seller housekeeping. */}
        {(auction.can_cancel || auction.can_relist) && (
          <div className="flex gap-2 border-t border-[var(--border)] pt-4">
            {auction.can_relist && (
              <button
                type="button"
                disabled={pending}
                onClick={() => act(() => relistAction(auction.id), t.auction.relistConfirm)}
                className="btn btn-primary btn-sm flex-1 justify-center disabled:opacity-50"
              >
                {t.auction.relist}
              </button>
            )}
            {auction.can_cancel && (
              <button
                type="button"
                disabled={pending}
                onClick={() => act(() => cancelAuctionAction(auction.id), t.auction.cancelConfirm)}
                className="btn btn-outline btn-sm disabled:opacity-50"
              >
                {t.auction.cancel}
              </button>
            )}
          </div>
        )}

        {auction.reserve_price != null && (
          <div className="text-xs text-[var(--muted)] border-t border-[var(--border)] pt-3">
            {t.auction.reservePrice}: {fmtMoney(auction.reserve_price, currency, locale)}
          </div>
        )}
      </Card>

      <Card>
        <CardHeader title={t.auction.history} />
        {bids.length === 0 ? (
          <div className="p-5 text-sm text-[var(--muted)]">{t.auction.noHistory}</div>
        ) : (
          <>
            <ul className="divide-y divide-[var(--border)]">
              {visibleBids.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <span className="min-w-0 truncate">
                    <span className={b.is_me ? "font-semibold text-[var(--primary)]" : ""}>
                      {b.is_me ? t.auction.you : t.auction.bidderAlias(b.alias_no)}
                    </span>
                    {b.kind === "auto" && <span className="text-[var(--muted)]"> · {t.auction.auto}</span>}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="font-semibold">{fmtMoney(b.amount, currency, locale)}</span>
                    <span className="block text-[11px] text-[var(--muted)]">{relative(b.created_at, locale)}</span>
                  </span>
                </li>
              ))}
            </ul>
            {bids.length > 8 && (
              <div className="px-5 py-3">
                <button type="button" onClick={() => setShowAll((v) => !v)} className="btn btn-ghost btn-sm">
                  {showAll ? t.auction.showLess : t.auction.showAll}
                </button>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
