"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import { adminApproveListing, adminCreateListing, adminRejectListing, adminSetAuctionRuns } from "@/lib/services";
import { parseBody } from "@/lib/listing-form";
import { requireRole } from "@/lib/session";

type Result = ActionResult;

export async function approveListingAction(
  id: number,
  note?: string,
  photos?: string[],
  photosReason?: string,
): Promise<Result> {
  try {
    await requireRole("admin");
    await adminApproveListing(id, { note: note || undefined, photos, photos_reason: photosReason || undefined });
    // The layout too: the nav badges count this queue.
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

export async function rejectListingAction(id: number, reason: string): Promise<Result> {
  try {
    await requireRole("admin");
    await adminRejectListing(id, reason);
    // The layout too: the nav badges count this queue.
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

/**
 * Staff posting stock. The listing is live the moment this returns: an admin is
 * the approver, so queueing it for moderation would only be them queueing work
 * for themselves. Omitting the seller posts it under Fermachi's own account.
 */
export async function createAdminListingAction(formData: FormData): Promise<Result> {
  try {
    await requireRole("admin");
    const body = parseBody(formData);
    if (!body.category_id) return { ok: false, message: "Category is required." };
    if (!body.title) return { ok: false, message: "Title is required." };
    if (body.sale_mode === "auction" && !body.auction?.starting_price) {
      return { ok: false, message: "A starting price is required for an auction." };
    }
    if (body.sale_mode === "auction" && !body.lot_grade) {
      return { ok: false, message: "Say whether the lot is reparable, for parts, or scrap." };
    }

    const providerRaw = formData.get("provider_id");
    const providerId = typeof providerRaw === "string" && providerRaw.trim() ? Number(providerRaw) : null;

    await adminCreateListing({ ...body, provider_id: providerId });
    revalidatePath("/admin/listings");
    revalidatePath("/admin/auctions");
    revalidatePath("/");
    revalidatePath("/auctions");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

/** Give a lot more auction attempts, or put it back on the house limit. */
export async function setAuctionRunsAction(id: number, allowed: number | null): Promise<Result> {
  try {
    await requireRole("admin");
    await adminSetAuctionRuns(id, allowed);
    revalidatePath(`/admin/listings/${id}`);
    revalidatePath("/admin/auctions");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
