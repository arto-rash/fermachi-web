"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { cropImage, getProviderListing, updateProviderListing, uploadImage } from "@/lib/services";
import { requireRole } from "@/lib/session";
import type { Crop } from "@/lib/banner";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): { ok: false; message: string } {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

/**
 * Save the parts of a lot staff actually correct after it is up.
 *
 * The listing is re-read first and sent back whole, because the update route
 * takes the same request as creation: anything left out of the body would be
 * cleared rather than kept.
 */
export async function saveLotAction(
  auctionId: number,
  listingId: number,
  input: { title: string; description: string; lot_grade: string; photos: string[]; originals: string[] },
): Promise<Result> {
  try {
    await requireRole("admin");
    const current = await getProviderListing(listingId);
    if (current.category_id == null) return { ok: false, message: "Listing has no category" };

    await updateProviderListing(listingId, {
      category_id: current.category_id,
      type: current.type,
      title: input.title.trim(),
      description: input.description.trim() || null,
      status: current.status,
      sale_mode: current.sale_mode,
      lot_grade: input.lot_grade,
      currency: current.currency,
      unit: current.unit,
      quantity_available: current.quantity_available,
      attributes: current.attributes ?? null,
      video_url: current.video_url,
      photo_urls: input.photos,
      photo_originals: input.originals,
      // Ignored on update, but the shared request still validates it.
      auction: current.auction
        ? { starting_price: current.auction.starting_price, duration_days: current.auction.duration_days ?? 7 }
        : null,
    });

    revalidatePath("/admin/auctions");
    revalidatePath(`/admin/auctions/${auctionId}/edit`);
    revalidatePath(`/auctions/${auctionId}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function uploadLotPhotoAction(
  formData: FormData,
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  try {
    await requireRole("admin");
    const file = formData.get("file");
    if (!(file instanceof File)) return { ok: false, message: "No file" };
    const { url } = await uploadImage(file);
    return { ok: true, url };
  } catch (e) {
    return err(e);
  }
}

/** Re-frame a stored photo into a new file; the source is left where it is. */
export async function cropLotPhotoAction(
  url: string,
  crop: Crop,
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  try {
    await requireRole("admin");
    const res = await cropImage(url, crop);
    return { ok: true, url: res.url };
  } catch (e) {
    return err(e);
  }
}
