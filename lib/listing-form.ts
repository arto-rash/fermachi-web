/**
 * Turn the listing form's FormData into the API body.
 *
 * Lives outside the server-action files because both the member wizard and the
 * admin page submit the same field names, and a "use server" module may only
 * export async functions, so it could not be shared from there.
 */

import type {
  ConditionRating,
  ListingStatus,
  ListingType,
  PriceUnit,
  SaleMode,
} from "@/lib/api-types";
import type { ProviderListingBody } from "@/lib/services";

/** The key components a lot's condition report rates (mirrors the API). */
const CONDITION_COMPONENTS = [
  "engine",
  "transmission",
  "hydraulics",
  "undercarriage",
  "cab_electrics",
  "tyres",
] as const;

export function parseBody(formData: FormData): ProviderListingBody {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const num = (k: string): number | null => {
    const v = get(k);
    if (!v) return null;
    const n = Number(v);
    return isFinite(n) ? n : null;
  };

  const type = (get("type") || "rental") as ListingType;
  const status = (get("status") || null) as ListingStatus | null;
  const price_unit = (get("price_unit") || null) as PriceUnit | null;

  // Optional free-form attributes (currently only horsepower for rentals).
  const attributes: Record<string, unknown> = {};
  const hp = num("horsepower");
  if (hp != null) attributes.horsepower = hp;

  // What a buyer who cannot come and look is actually buying: the machine's
  // identity and how each key component rated at inspection.
  for (const key of ["make", "model", "serial_number", "maintenance_history"] as const) {
    const v = get(key);
    if (v) attributes[key] = v;
  }
  for (const key of ["year", "hours"] as const) {
    const v = num(key);
    if (v != null) attributes[key] = v;
  }
  const condition: Record<string, ConditionRating> = {};
  for (const component of CONDITION_COMPONENTS) {
    const v = get(`condition_${component}`);
    if (v) condition[component] = v as ConditionRating;
  }
  if (Object.keys(condition).length) attributes.condition = condition;

  // Auction lots carry their numbers on the auction block, not on the listing:
  // a lot has no asking price, it has a starting bid.
  const saleMode = (get("sale_mode") || "fixed") as SaleMode;
  const isAuction = saleMode === "auction";
  // A lot filed into a dated sale closes with the sale, so it carries no run
  // length of its own.
  const eventId = num("auction_event_id");
  const auction = isAuction
    ? {
        starting_price: num("auction_starting_price") ?? 0,
        reserve_price: num("auction_reserve_price"),
        buy_now_price: num("auction_buy_now_price"),
        event_id: eventId,
        duration_days: eventId != null ? null : (num("auction_duration_days") ?? 7),
        // datetime-local gives a local wall clock; the API parses it as such.
        scheduled_start_at: eventId != null ? null : get("auction_scheduled_start_at") || null,
      }
    : null;

  return {
    category_id: num("category_id") ?? 0,
    type,
    sale_mode: saleMode,
    lot_grade: isAuction ? get("lot_grade") || null : null,
    auction,
    title: get("title"),
    description: get("description") || null,
    status,
    price: isAuction ? null : num("price"),
    price_unit: isAuction ? null : price_unit,
    currency: "AZN",
    city: get("city") || null,
    current_lat: num("current_lat"),
    current_lng: num("current_lng"),
    service_radius_km: num("service_radius_km"),
    quantity_available: num("quantity_available"),
    unit: get("unit") || null,
    photo_url: get("photo_url") || null,
    video_url: get("video_url") || null,
    attributes: Object.keys(attributes).length ? attributes : null,
  };
}
