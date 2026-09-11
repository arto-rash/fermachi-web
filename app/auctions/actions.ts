"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import {
  acceptAuctionReserve,
  buyAuctionNow,
  cancelAuction,
  confirmSimaVerification,
  declineAuctionReserve,
  getAuction,
  listAuctionBids,
  listAuctions,
  placeBid,
  relistAuction,
  startSimaVerification,
  unwatchAuction,
  watchAuction,
  type AuctionSearch,
  type SimaChallenge,
} from "@/lib/services";
import type { Auction, AuctionBid, BidOutcome } from "@/lib/api-types";
import type { PageMeta } from "@/components/Pagination";

export type Result<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; message: string; code?: string; minNextBid?: number };

/** Flatten a Laravel error body into one message, keeping the machine code. */
function err(e: unknown): { ok: false; message: string; code?: string; minNextBid?: number } {
  if (e instanceof ApiError) {
    const b = e.body as
      | { message?: string; code?: string; min_next_bid?: number; errors?: Record<string, string[]> }
      | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return {
      ok: false,
      message: detail || b?.message || e.message,
      code: b?.code,
      minNextBid: b?.min_next_bid,
    };
  }
  return { ok: false, message: (e as Error).message };
}

export interface AuctionFilters {
  status: "live" | "scheduled" | "ended";
  categoryId: number | null;
  q: string;
  sort: "ending_soon" | "newest" | "price_asc" | "price_desc";
}

/** The catalogue query, run on the server so category subtrees filter properly. */
export async function searchAuctions(
  filters: AuctionFilters,
  page: number,
): Promise<{ items: Auction[]; meta: PageMeta }> {
  const query: AuctionSearch = { status: filters.status, sort: filters.sort, per_page: 24, page };
  if (filters.categoryId != null) query.category_id = filters.categoryId;
  const q = filters.q.trim();
  if (q) query.q = q;
  const res = await listAuctions(query);
  return { items: res.data, meta: res.meta };
}

/**
 * One lot's current state plus the newest history rows. The live panel calls
 * this on mount (the client router cache can hold a 30s-old page) and every
 * ten seconds as the fallback for when Reverb is unreachable.
 */
export async function pollAuction(id: number): Promise<{ auction: Auction; bids: AuctionBid[] } | null> {
  try {
    const [auction, bids] = await Promise.all([getAuction(id), listAuctionBids(id, 1)]);
    return { auction, bids: bids.data };
  } catch {
    return null;
  }
}

export async function placeBidAction(
  id: number,
  maxAmount: number,
): Promise<Result<{ auction: Auction; outcome: BidOutcome }>> {
  try {
    const res = await placeBid(id, maxAmount);
    revalidatePath(`/auctions/${id}`);
    return { ok: true, data: { auction: res.data, outcome: res.outcome } };
  } catch (e) {
    return err(e);
  }
}

export async function watchAction(id: number, on: boolean): Promise<Result<Auction>> {
  try {
    const auction = on ? await watchAuction(id) : await unwatchAuction(id);
    revalidatePath("/farmer/auctions");
    return { ok: true, data: auction };
  } catch (e) {
    return err(e);
  }
}

export async function cancelAuctionAction(id: number, reason?: string): Promise<Result<Auction>> {
  try {
    const auction = await cancelAuction(id, reason);
    revalidatePath(`/auctions/${id}`);
    revalidatePath("/farmer/auctions");
    return { ok: true, data: auction };
  } catch (e) {
    return err(e);
  }
}

export async function acceptReserveAction(id: number): Promise<Result<Auction>> {
  try {
    const auction = await acceptAuctionReserve(id);
    revalidatePath(`/auctions/${id}`);
    revalidatePath("/farmer/bookings");
    return { ok: true, data: auction };
  } catch (e) {
    return err(e);
  }
}

export async function declineReserveAction(id: number): Promise<Result<Auction>> {
  try {
    const auction = await declineAuctionReserve(id);
    revalidatePath(`/auctions/${id}`);
    return { ok: true, data: auction };
  } catch (e) {
    return err(e);
  }
}

/** Take the lot outright rather than waiting for the sale. */
export async function buyNowAction(id: number): Promise<Result<Auction>> {
  try {
    const auction = await buyAuctionNow(id);
    revalidatePath(`/auctions/${id}`);
    revalidatePath("/farmer/bookings");
    return { ok: true, data: auction };
  } catch (e) {
    return err(e);
  }
}

/** Open a SIMA challenge for the member to confirm in their SIMA app. */
export async function startSimaAction(): Promise<Result<SimaChallenge>> {
  try {
    return { ok: true, data: await startSimaVerification() };
  } catch (e) {
    return err(e);
  }
}

/** Collect the signed result; the member can bid from here on. */
export async function confirmSimaAction(reference: string): Promise<Result<undefined>> {
  try {
    await confirmSimaVerification(reference);
    revalidatePath("/auctions", "layout");
    revalidatePath("/profile");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function relistAction(id: number): Promise<Result<Auction>> {
  try {
    const auction = await relistAuction(id);
    revalidatePath("/farmer/auctions");
    revalidatePath("/auctions");
    return { ok: true, data: auction };
  } catch (e) {
    return err(e);
  }
}
