"use server";

import { searchListings, type ListingSearch } from "@/lib/services";
import { MARKET_PAGE_SIZE } from "@/lib/pagination";
import type { Listing, Segment } from "@/lib/api-types";
import type { PageMeta } from "@/components/Pagination";

/** The customer Discover filters, mirrored from the mobile app's Discover tab. */
export interface MarketFilters {
  segment: Segment | null;
  categoryId: number | null;
  q: string;
  lat: number | null;
  lng: number | null;
  radiusKm: number | null;
}

/**
 * Server-side marketplace search — the web twin of mobile's DiscoveryApi.search.
 * Filtering (type, category subtree, text, radius) happens on the API, not in the
 * browser, so drilling into a deep category returns every match across all pages
 * instead of only what a page had already loaded.
 */
export async function searchMarket(
  filters: MarketFilters,
  page: number,
): Promise<{ items: Listing[]; meta: PageMeta }> {
  const query: ListingSearch = { per_page: MARKET_PAGE_SIZE, page };
  if (filters.segment) query.segment = filters.segment;
  if (filters.categoryId != null) query.category_id = filters.categoryId;
  const q = filters.q.trim();
  if (q) query.q = q;
  if (filters.lat != null && filters.lng != null && filters.radiusKm != null) {
    query.lat = filters.lat;
    query.lng = filters.lng;
    query.radius_km = filters.radiusKm;
  }
  const res = await searchListings(query);
  return { items: res.data, meta: res.meta };
}
