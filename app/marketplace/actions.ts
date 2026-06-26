"use server";

import { searchListings } from "@/lib/services";
import { MARKET_PAGE_SIZE } from "@/lib/pagination";
import type { Listing } from "@/lib/api-types";
import type { PageMeta } from "@/components/Pagination";

/**
 * Fetch one more page of marketplace listings for the client-side "Load more".
 * The browser keeps its instant type/category/search/near filtering over the
 * accumulated set, so we just hand back the next slice + its pagination meta.
 */
export async function loadMoreListings(
  page: number,
): Promise<{ items: Listing[]; meta: PageMeta }> {
  const res = await searchListings({ per_page: MARKET_PAGE_SIZE, page });
  return { items: res.data, meta: res.meta };
}
