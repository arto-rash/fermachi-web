"use server";

import { ApiError } from "@/lib/api";
import { getListingContact } from "@/lib/services";
import { getT } from "@/lib/locale";
import type { ListingContact } from "@/lib/api-types";

/**
 * Fetch the seller's contact details for an imported listing.
 *
 * A server action rather than a browser fetch so the API base stays server-side
 * and the browser never talks to the API directly. It runs on the click, which
 * is what keeps the numbers out of the rendered page.
 */
export async function revealContactAction(
  listingId: number,
): Promise<{ ok: true; contact: ListingContact } | { ok: false; message: string }> {
  const t = await getT();
  try {
    return { ok: true, contact: await getListingContact(listingId) };
  } catch (e) {
    // 429 is the throttle doing its job; anything else is a genuine failure.
    const message =
      e instanceof ApiError && e.status === 429
        ? t.external.contactThrottled
        : t.external.somethingWrong;

    return { ok: false, message };
  }
}
