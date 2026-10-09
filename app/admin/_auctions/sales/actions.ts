"use server";

import { revalidatePath } from "next/cache";
import { actionError } from "@/lib/action-result";
import {
  adminCreateAuctionEvent,
  adminPublishAuctionEvent,
  adminUpdateAuctionEvent,
  type AuctionEventInput,
} from "@/lib/services";
import { requireRole } from "@/lib/session";

type SaleResult = { ok: true; id: number } | { ok: false; message: string };

function refresh(id?: number) {
  // The layout too: an unpublished sale is a work-inbox item.
  revalidatePath("/admin", "layout");
  revalidatePath("/auctions");
  if (id) revalidatePath(`/admin/auctions/sales/${id}`);
}

export async function createSaleAction(body: AuctionEventInput): Promise<SaleResult> {
  try {
    await requireRole("admin");
    const sale = await adminCreateAuctionEvent(body);
    refresh(sale.id);
    return { ok: true, id: sale.id };
  } catch (e) {
    return actionError(e);
  }
}

export async function updateSaleAction(id: number, body: AuctionEventInput): Promise<SaleResult> {
  try {
    await requireRole("admin");
    await adminUpdateAuctionEvent(id, body);
    refresh(id);
    return { ok: true, id };
  } catch (e) {
    return actionError(e);
  }
}

/** Publishing starts the countdown and opens every approved lot for bids. */
export async function publishSaleAction(id: number): Promise<SaleResult> {
  try {
    await requireRole("admin");
    await adminPublishAuctionEvent(id);
    refresh(id);
    return { ok: true, id };
  } catch (e) {
    return actionError(e);
  }
}
