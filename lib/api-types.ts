// Wire types matching the Fermachi backend (general provider marketplace).

export type Role = "member" | "admin";

export type ListingType = "rental" | "service" | "goods";

export type BookingKind = "booking" | "order" | "tractor_job";

export type BookingStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled";

export type ListingStatus =
  | "available"
  | "busy"
  | "maintenance"
  | "inactive"
  | "out_of_stock";

/** Our own members' listings, or an imported partner catalogue (referral only). */
export type ListingSource = "fermachi" | "tapagro";

/** How a listing is sold: at its price, or to the highest bidder (Hərrac). */
export type SaleMode = "fixed" | "auction";

/**
 * What a lot is worth buying for. Three different markets: a farmer wanting a
 * machine, a shop wanting a donor unit, and a yard buying by weight.
 */
export type LotGrade = "reparable" | "parts" | "scrap";

/** How a key component rated at inspection. */
export type ConditionRating = "works" | "repair" | "broken" | "unknown";

export type AuctionEventStatus = "draft" | "scheduled" | "live" | "closed" | "cancelled";

/** A sale: the dated catalogue lots belong to, and the countdown buyers plan around. */
export interface AuctionEvent {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  location: string | null;
  lat: number | null;
  lng: number | null;
  photo_url: string | null;
  status: AuctionEventStatus;
  starts_at: string | null;
  ends_at: string | null;
  seconds_until_start: number;
  seconds_until_end: number;
  lot_interval_seconds: number;
  inspection_note: string | null;
  lot_count: number | null;
  lots?: Auction[];
  server_time: string;
}

export type AuctionStatus =
  | "draft"
  | "scheduled"
  | "live"
  | "sold"
  | "reserve_not_met"
  | "unsold"
  | "cancelled"
  | "unpaid";

/** The auction summary embedded in a Listing (its current or latest run). */
export interface AuctionSummary {
  id: number;
  status: AuctionStatus;
  starting_price: number;
  current_price: number | null;
  min_next_bid: number;
  buy_now_price: number | null;
  can_buy_now: boolean;
  bid_count: number;
  ends_at: string | null;
  reserve_met: boolean | null;
  has_reserve: boolean;
  duration_days: number;
  scheduled_start_at: string | null;
  /** Only the seller and admins receive the reserve itself. */
  reserve_price?: number | null;
  /** Which attempt this run is. Seller and admin only, like the reserve. */
  run_no?: number | null;
}

export type PriceUnit =
  | "per_hour"
  | "per_day"
  | "per_hectare"
  | "per_trip"
  | "per_item"
  | "per_kg";

export type PaymentMethod = "cash" | "mobile_money" | "card" | "bank_transfer";

/** GeoJSON Polygon geometry: coordinates are [lng, lat] rings (outer ring first). */
export interface GeoJSONPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface User {
  id: number;
  name: string;
  /** Optional contact detail, not identity. The phone is the account identity. */
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  roles: Role[];
  /** Admins only: a staff/test account, left out of counts and exports. */
  is_test?: boolean;
  country: string | null;
  /** A place slug from GET /cities; region_label is its localized name. */
  region: string | null;
  region_label?: string | null;
  home_lat: string | number | null;
  home_lng: string | number | null;
  rating_avg: number;
  rating_count: number | null;
  is_active: boolean | null;
  phone_verified?: boolean;
  /** Identity proven with SIMA; required to bid at auction. */
  sima_verified?: boolean;
  sima_name?: string | null;
  /** How the member self-identified at signup (fermer / təchizatçı). */
  is_farmer?: boolean;
  is_seller?: boolean;
  /** Tractor side (FLOWS.md "Traktor işi"); owner/operator need admin approval. */
  is_tractor_owner?: boolean;
  is_operator?: boolean;
  owner_status?: ApprovalState;
  operator_status?: ApprovalState;
  owner_rejection_reason?: string | null;
  operator_rejection_reason?: string | null;
  /** True once they may publish a Goods listing (a VÖEN on the seller profile). */
  can_sell_goods?: boolean;
  /** The supplier business identity, present when eager-loaded (e.g. /me). */
  seller_profile?: SellerProfile | null;
  /** A tractor owner's identity (themselves and admins only). */
  owner_profile?: OwnerProfile | null;
  /** Distinct farming sectors across the user's farms (admin user list only). */
  sectors?: Array<{ slug: string; name: string; icon: string | null }>;
  created_at: string;
  /** Set only for soft-deleted (self-deleted) accounts; admins see these. */
  deleted_at?: string | null;
}

/** A selling member's (təchizatçı) minimal business identity. */
export interface SellerProfile {
  business_name: string;
  voen: string | null;
  has_voen: boolean;
  categories: { id: number; slug: string; name: string; icon: string | null }[];
}

export interface Category {
  id: number;
  parent_id: number | null;
  type: ListingType;
  name: string;
  slug: string;
  default_price_unit: PriceUnit | null;
  icon: string | null;
  description: string | null;
  is_active: boolean;
  /** Ordered through the tractor-job flow, not as an open request (once it's open). */
  tractor_work?: boolean;
  /** Nested subtree (three levels max); present on the categories index. */
  children?: Category[];
}

/** One segment of a listing's category breadcrumb (root -> leaf). */
/**
 * The three shelves the marketplace browses by.
 *
 * Distinct from `ListingType`, which says how a listing is transacted (rent,
 * hire, buy). Nobody shops that way: a tractor to rent and a tractor for sale
 * are both "Texnika", though their types are `rental` and `goods`.
 */
export type Segment = "machinery" | "services" | "supplies";

/** Root of the imported machinery-for-sale tree; `goods`, but not a consumable. */
export const MACHINERY_SALE_ROOT = "machinery-sale";

/** Whether a category belongs on the given shelf. */
export function categoryInSegment(c: Category, segment: Segment, saleIds: Set<number>): boolean {
  if (segment === "machinery") return c.type === "rental" || saleIds.has(c.id);
  if (segment === "services") return c.type === "service";
  return c.type === "goods" && !saleIds.has(c.id);
}

/** Ids of the machinery-for-sale root and everything under it. */
export function machinerySaleIds(categories: Category[]): Set<number> {
  const out = new Set<number>();
  const collect = (c: Category) => {
    out.add(c.id);
    (c.children ?? []).forEach(collect);
  };
  const find = (list: Category[]): void => {
    for (const c of list) {
      if (c.slug === MACHINERY_SALE_ROOT) collect(c);
      else find(c.children ?? []);
    }
  };
  find(categories);
  return out;
}

export interface CategoryPathNode {
  id: number;
  name: string;
  slug: string;
}

export interface Farm {
  id: number;
  name: string;
  address: string | null;
  /** A place slug from GET /cities; region_label is its localized name. */
  region: string | null;
  region_label?: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
  /** Null/absent for point-only farms (no boundary drawn). */
  size_hectares: number | null;
  /** GeoJSON Polygon outlining the field, or null if not drawn yet. */
  boundary: GeoJSONPolygon | null;
  primary_crop: string | null;
  soil_type: string | null;
  notes: string | null;
  sectors?: Sector[];
  created_at: string;
}

/** A production sector a farm operates in (crops, livestock, dairy ...). */
export interface Sector {
  id: number;
  slug: string;
  name: string;
  icon: string | null;
}

export type EquipmentTrackingStatus = "coming_soon" | "manual" | "live";

/** A machine the user owns. `category` is the type (a rental category) or null
 *  for free-text "Other"; `functions` are the service categories it performs. */
export interface Equipment {
  id: number;
  name: string;
  serial_number: string | null;
  category_id: number | null;
  type_other: string | null;
  /** Slug of the equipment type category, or "other". */
  type_slug: string;
  /** Display name of the type (category name, or the free-text "Other" label). */
  type_name: string;
  category: Category | null;
  functions: Category[];
  function_ids: number[];
  tracking_status: EquipmentTrackingStatus;
  last_lat: number | null;
  last_lng: number | null;
  last_location_at: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  /** Tractor details and per-work rates. */
  services?: EquipmentService[];
  make?: string | null;
  model?: string | null;
  year?: number | null;
  horsepower?: number | null;
  plate_number?: string | null;
  photos?: string[];
  base_lat?: number | null;
  base_lng?: number | null;
  service_radius_km?: number | null;
  ha_per_day?: number | null;
  /** Tractor approval (FLOWS.md "Traktor işi"): the admin checks the texpasport. */
  has_texpasport?: boolean;
  has_texpasport_back?: boolean;
  approval_status?: EquipmentApproval | null;
  approval_reason?: string | null;
  reviewed_at?: string | null;
  /** False for a company's tractor I'm assigned to drive (Şirkət operatorları). */
  is_mine?: boolean;
  /** The company, only when the tractor isn't mine. */
  owner?: { id: number; name: string } | null;
  /** Who may drive it, only on the owner's view. */
  operators?: { id: number; name: string }[];
}

/** A company's driver: who, and which of the company's tractors they drive. */
export interface CrewMember {
  id: number;
  name: string;
  phone: string | null;
  avatar_url: string | null;
  equipment_ids: number[];
}

export interface CrewList {
  data: CrewMember[];
  tractors: { id: number; name: string }[];
}

export type EquipmentApproval = "pending" | "approved" | "rejected";

/** One work a machine does, with its own rate and pace. */
export interface EquipmentService {
  category_id: number;
  slug: string;
  name: string;
  price_per_ha: number | null;
  ha_per_day: number | null;
}

export type ApprovalState = "none" | "pending" | "approved" | "rejected";

/** A tractor work with its reference economics per hectare. */
export interface TractorService {
  is_active?: boolean;
  id: number;
  category_id: number;
  slug: string;
  name: string;
  parent_slug: string | null;
  reference_price_per_ha: number;
  fuel_l_per_ha: number;
  operator_rate_per_ha: number | null;
  icon: string | null;
  sort_order: number;
  /** The group's name (the parent category, e.g. "Şumlama"). */
  parent_name?: string | null;
  /** Admin-uploaded photo; null = the bundled one (lib/photos.ts). */
  image_url?: string | null;
  /** Months 1–12 the work is in season, and whether this month is one. */
  season_months?: number[];
  in_season?: boolean;
  /** Tractor jobs posted for it in the last 90 days (public catalogue only). */
  orders_last_90d?: number;
}

export interface TractorCatalog {
  data: TractorService[];
  fuel_price_per_l: number;
  commission_rate: number;
  enabled: boolean;
}

export type OwnerKind = "company" | "person";

/** Who stands behind a tractor owner's account, and whether they drive. */
export interface OwnerProfile {
  kind: OwnerKind;
  business_name: string | null;
  voen: string | null;
  /** Masked (•••••7P) on the member's own view. */
  fin: string | null;
  has_id_document: boolean;
  drives_self: boolean;
}

export interface OperatorProfile {
  experience_years: number | null;
  licence_number: string | null;
  licence_photo_url: string | null;
  has_licence_document?: boolean;
  bio: string | null;
  home_lat: number | null;
  home_lng: number | null;
  radius_km: number;
  is_available: boolean;
  min_rate_per_ha: number | null;
  machine_type_ids?: number[];
}

export interface Listing {
  id: number;
  type: ListingType;
  category_id: number | null;
  category: Category | null;
  /** Root-to-leaf breadcrumb of the category; present whenever `category` is. */
  category_path?: CategoryPathNode[];
  title: string;
  description: string | null;
  status: ListingStatus;
  price: number | null;
  price_unit: PriceUnit | null;
  currency: string | null;
  unit: string | null;
  quantity_available: number | null;
  location: {
    /** Slug from GET /cities, and its name in the request's locale. */
    city?: string | null;
    city_name?: string | null;
    lat: number | null;
    lng: number | null;
    service_radius_km: number | null;
  };
  distance_km: number | null;
  attributes: Record<string, unknown>;
  rating_avg: number;
  rating_count: number;
  photo_url: string | null;
  photos?: string[];
  /** The uncropped source behind each photo, parallel to `photos`. */
  photos_original?: string[];
  video_url?: string | null;
  approval_status?: "pending" | "approved" | "rejected";
  rejection_reason?: string | null;
  /** When it last went to the moderation queue (admin lists). */
  submitted_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  /** Admin review of a pending listing: its place in the queue. */
  queue?: ModerationQueue;
  /**
   * Set only when the seller withdrew the listing. Every other endpoint hides
   * trashed rows, so this is null there; the admin review route resolves them
   * on purpose, because its notification can outlive the listing.
   */
  deleted_at?: string | null;
  /** Paid promotion: true while the promotion window is active (floats to top). */
  is_premium?: boolean;
  /** ISO timestamp the premium promotion runs until, or null when not promoted. */
  premium_until?: string | null;
  /** Where the listing came from. Our own members post "fermachi" listings. */
  source?: ListingSource;
  /**
   * Imported from a partner catalogue. These render as normal cards but cannot
   * be ordered: the detail page reveals the seller's contact details instead,
   * and the server rejects any booking against them.
   */
  is_external?: boolean;
  /** The partner's product page. Null for sources that do not link out. */
  external_url?: string | null;
  /** The partner shop's name, shown where a provider name normally goes. */
  external_store_name?: string | null;
  /** Null on imported listings: no Fermachi member stands behind them. */
  provider: User | null;
  /** fixed (default) or auction. Auction lots live under /auctions. */
  sale_mode?: SaleMode;
  /** reparable | parts | scrap, on an auction lot. */
  lot_grade?: LotGrade | null;
  /** The lot's current auction run, when the endpoint eager-loads it. */
  auction?: AuctionSummary | null;
  /** Auction attempts used and allowed. Seller and admin only. */
  auction_runs_used?: number;
  auction_runs_allowed?: number;
  /** Set when staff posted this listing on somebody's behalf. */
  created_by_admin_id?: number | null;
}

/** One history row of an auction. The bidder is only ever an alias number. */
export interface AuctionBid {
  id: number;
  alias_no: number;
  amount: number;
  kind: "bid" | "auto";
  created_at: string;
  is_me: boolean;
}

/**
 * One auction run. Public fields are safe for a guest; the viewer block is
 * present only for a signed-in member; `reserve_price` only for the seller
 * or an admin; `order` only for the seller, the winner or an admin.
 */
export interface Auction {
  id: number;
  status: AuctionStatus;
  /** Admin lists: why the work inbox flagged it (see admin.attention.auction). */
  attention_reason?: string | null;
  currency: string;
  listing_id: number;
  listing?: Listing;
  seller_id: number;
  /** The sale this lot belongs to, and its turn in the closing order. */
  event_id: number | null;
  event?: AuctionEvent | null;
  lot_number: number | null;
  starting_price: number;
  current_price: number | null;
  min_next_bid: number;
  increment: number;
  bid_count: number;
  bidder_count: number;
  /** Take it outright instead of waiting; `can_buy_now` says if it is still on. */
  buy_now_price: number | null;
  can_buy_now: boolean;
  bought_now_at: string | null;
  has_reserve: boolean;
  reserve_met: boolean | null;
  duration_days: number | null;
  scheduled_start_at: string | null;
  starts_at: string | null;
  ends_at: string | null;
  original_ends_at: string | null;
  extension_count: number;
  is_extended: boolean;
  seconds_left: number;
  closed_at: string | null;
  reserve_decision_due_at: string | null;
  payment_due_at: string | null;
  leading_alias_no: number | null;
  winner_alias_no: number | null;
  hammer_price: number | null;
  watchers_count: number | null;
  /** The API's clock at response time; clients count down from this. */
  server_time: string;
  // ---- viewer-only ----
  my_alias_no?: number | null;
  my_max_bid?: number | null;
  am_leading?: boolean;
  i_won?: boolean;
  is_watching?: boolean | null;
  is_seller?: boolean;
  can_bid?: boolean;
  /** The viewer must verify with SIMA before they can bid or buy. */
  needs_sima?: boolean;
  can_buy_now_now?: boolean;
  can_cancel?: boolean;
  can_accept_reserve?: boolean;
  can_relist?: boolean;
  // ---- seller / admin ----
  reserve_price?: number | null;
  /** Which attempt this run is: 1, 2, 3. */
  run_no?: number | null;
  /** Attempts this lot has used, and how many it may have in total. */
  runs_used?: number | null;
  runs_allowed?: number | null;
  // ---- seller / winner / admin ----
  order?: {
    id: number;
    reference: string;
    status: BookingStatus;
    is_funded: boolean | null;
    is_completed: boolean;
  } | null;
}

/** What placing a bid did, returned next to the fresh auction. */
export interface BidOutcome {
  am_leading: boolean;
  reason: "leading" | "raised" | "outbid" | "tie_lost";
  extended: boolean;
}

/** The live payload broadcast on the public `auction.{id}` channel. */
export interface BidPlacedPayload {
  auction_id: number;
  status: AuctionStatus;
  current_price: number | null;
  min_next_bid: number;
  increment: number;
  bid_count: number;
  bidder_count: number;
  ends_at: string | null;
  extension_count: number;
  extended: boolean;
  reserve_met: boolean | null;
  leading_alias_no: number | null;
  server_time: string;
  last_bid: AuctionBid;
}

export interface AuctionClosedPayload {
  auction_id: number;
  status: AuctionStatus;
  current_price: number | null;
  hammer_price: number | null;
  winner_alias_no: number | null;
  closed_at: string | null;
  server_time: string;
}

/**
 * How to reach the seller behind an imported listing. Served only by
 * /listings/{id}/contact, never as part of a Listing, so the numbers stay out
 * of page payloads that crawlers read.
 */
export interface ListingContact {
  seller: string | null;
  phones: {
    /** Formatted for reading: "+994 50 828 28 28". */
    display: string;
    /** Dialable form for a tel: link, or null when the digits aren't a real number. */
    tel: string | null;
  }[];
  email: string | null;
  website: string | null;
  address: string | null;
  delivery_cities: string[];
}

/** Admin-managed promo banner shown in the dashboard carousel. */
export interface Banner {
  id: number;
  title: string | null;
  /** False when the artwork carries its own headline: the title is then alt text only. */
  show_title: boolean;
  image_url: string;
  /** The picture's own proportions; the slot follows them, within limits. */
  image_width?: number | null;
  image_height?: number | null;
  /** The visible rectangle, in fractions of the original. Null shows all of it. */
  crop?: { x: number; y: number; w: number; h: number } | null;
  /** Where a click navigates: an in-app path (e.g. "/discover") or a full URL. */
  link_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string | null;
}

/** What the admin editor sends when creating/updating a banner. */
export interface BannerInput {
  title?: string | null;
  show_title?: boolean;
  image_url?: string;
  image_width?: number | null;
  image_height?: number | null;
  crop_x?: number | null;
  crop_y?: number | null;
  crop_w?: number | null;
  crop_h?: number | null;
  link_url?: string | null;
  is_active?: boolean;
  sort_order?: number;
}

/** Our own vocabulary for the sky, so a provider swap never reaches the client. */
export type WeatherCondition =
  | "clear"
  | "partly_cloudy"
  | "cloudy"
  | "rain"
  | "storm"
  | "snow"
  | "fog";

/** What the advice is about, so the card can pick an icon and a tone. */
export type WeatherAdviceKey = "frost" | "rain" | "wind" | "heat" | "calm";

export interface WeatherDay {
  /** ISO date; the client formats it in its own locale. */
  date: string;
  min_c: number;
  max_c: number;
  wind_kmh: number;
  rain_chance: number;
  condition: WeatherCondition;
}

export interface Weather {
  /** The farm's name when there is one, else the nearest settlement. */
  place: string | null;
  /** Always the nearest settlement (the home chip, "Şəki · 18°"). */
  town?: string | null;
  /** Whether the coordinates came from a farm or from the account. */
  source: "farm" | "home";
  lat: number;
  lng: number;
  temperature_c: number;
  feels_like_c: number;
  wind_kmh: number;
  humidity: number;
  condition: WeatherCondition;
  /** The one line worth reading, already localized by the API. */
  advice: { key: WeatherAdviceKey; message: string };
  days: WeatherDay[];
}

export type CannotTakeReason = "not_approved" | "no_tractor" | "tractor_pending" | "too_far" | "work_not_done";

export interface Booking {
  id: number;
  reference: string;
  /** Admin lists: why the work inbox flagged it (see admin.attention.booking). */
  attention_reason?: string | null;
  /** Shared user-to-user conversation backing this booking's chat, if started. */
  conversation_id?: number | null;
  kind: BookingKind;
  status: BookingStatus;
  /** Set when the order settles a won auction (5% commission, pay-by deadline). */
  auction_id?: number | null;
  auction_payment_due_at?: string | null;
  /** True for open requests with no provider yet (claimable). */
  is_open?: boolean;
  /** Distance from the query point in km (only on the nearby-requests feed). */
  distance_km?: number | null;
  currency: string | null;
  estimated_hectares: number | null;
  actual_hectares: number | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  quantity: number | null;
  unit_price: number | null;
  quoted_price: number | null;
  /** Price locked by both sides; work can't start (and the bill is fixed) until set. */
  agreed_price: number | null;
  /** User id of whoever made the current `quoted_price` proposal. */
  price_proposed_by: number | null;
  price_agreed_at: string | null;
  final_price: number | null;
  /** Late-cancellation fee owed (set when cancelling inside the free window). */
  cancellation_fee?: number | null;
  /** Goods orders: pickup (free) | seller_delivery (fee) | platform (soon). */
  delivery_method?: "pickup" | "seller_delivery" | "platform" | null;
  delivery_fee?: number | null;
  /** What the customer owes right now (price + delivery + buyer fee, or the cancel fee). */
  total_due?: number | null;
  /** Buyer-side commission (0 today; the buyer pays no service fee), and its rate. */
  buyer_commission_rate?: number;
  buyer_fee?: number | null;
  /** Seller-side commission rate (e.g. 0.20) and the provider's net after it. */
  commission_rate?: number;
  provider_net?: number | null;
  /** FREE cancellation deadline; later cancellations incur the fee. */
  cancellable_until: string | null;
  /** Earliest a job may be started (start button is hidden until then). */
  startable_at?: string | null;
  /** The escrow has been RELEASED to the provider (held → completed). */
  is_paid?: boolean;
  /** The buyer has funded escrow (money held or released). */
  is_funded?: boolean;
  /** The provider has confirmed their side is done. */
  provider_done_at?: string | null;
  /** The customer has confirmed the job is done (releases the escrow). */
  customer_done_at?: string | null;
  /** The current user already left a review. */
  has_my_review?: boolean;
  location: {
    lat: number | null;
    lng: number | null;
    address: string | null;
    /** The field to work: drawn with the order, else the farm's. */
    boundary?: GeoJSONPolygon | null;
    /** The nearest place on our list ("Lənkəran"), for a pin with no farm. */
    region_label?: string | null;
  };
  notes: string | null;
  completion_notes: string | null;
  cancellation_reason: string | null;
  requested_at: string;
  scheduled_for: string | null;
  /** A schedule-change proposal awaiting the other side's consent. */
  proposed_scheduled_for: string | null;
  /** Pending + scheduled time already passed → can no longer be accepted. */
  is_expired?: boolean;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  customer: User;
  provider: User | null;
  farm: Farm | null;
  category: Category | null;
  listing: Listing | null;
  // ---- Tractor jobs (kind "tractor_job"; FLOWS.md "Traktor işi") ----
  stage?: TractorStage | null;
  /** How the farmer pays: cash, a bank transfer to us, or card; null before. */
  payment_method?: PaymentMethod | null;
  window_start?: string | null;
  window_end?: string | null;
  price_min_per_ha?: number | null;
  price_max_per_ha?: number | null;
  price_per_ha?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  proposed_start_date?: string | null;
  proposed_end_date?: string | null;
  dates_proposed_by?: number | null;
  funding_due_at?: string | null;
  operator_rate_per_ha?: number | null;
  operator_pay?: number | null;
  offers_count?: number | null;
  reference_price_per_ha?: number | null;
  my_role?: "customer" | "provider" | "operator" | null;
  tractor?: JobTractor | null;
  operator?: User | null;
  /** First come, first served: the price the farmer ordered at, and its total. */
  offered_price_per_ha?: number | null;
  offered_total?: number | null;
  /** Open-jobs feed: whether I can take it, else why; my widest tractor radius. */
  can_take?: boolean;
  cannot_take_reason?: CannotTakeReason | null;
  reach_km?: number | null;
  matching_equipment?: MatchingTractor[];
  my_offer?: JobOffer | null;
  /** Billing: hectares billed (actual, capped at paid), owner's net, commission, refund. */
  billed_hectares?: number | null;
  owner_net?: number | null;
  commission_amount?: number | null;
  refunded_amount?: number | null;
  /** Finished jobs: whom I can rate (the farmer rates owner and operator apart). */
  review_targets?: { id: number; name: string; role: "owner" | "operator" | "farmer"; reviewed: boolean }[];
}

export type TractorStage =
  | "open"
  | "needs_operator"
  | "awaiting_funding"
  | "awaiting_bank"
  | "ready"
  | "in_progress"
  | "awaiting_confirmation"
  | "completed"
  | "cancelled";

/** The tractor on a job (summary). */
export interface JobTractor {
  id: number;
  name: string;
  make: string | null;
  model: string | null;
  year: number | null;
  horsepower: number | null;
  plate_number: string | null;
}

/** A person on an invite (no contacts). */
export interface InvitePerson {
  id: number;
  name: string;
  avatar_url: string | null;
  rating_avg: number;
  rating_count: number;
}

/** An owner's invite to an operator to drive a job; the job comes in short. */
export interface OperatorInvite {
  id: number;
  booking_id: number;
  status: "pending" | "accepted" | "declined" | "expired" | "cancelled";
  rate_per_ha: number;
  total_pay: number;
  expires_at: string | null;
  responded_at: string | null;
  created_at: string | null;
  distance_km: number | null;
  owner: InvitePerson | null;
  operator: InvitePerson | null;
  job: {
    id: number;
    reference: string;
    category: { id: number; slug: string; name: string } | null;
    hectares: number;
    start_date: string | null;
    end_date: string | null;
    place: string | null;
    tractor: { id: number; name: string; make: string | null; model: string | null; horsepower: number | null } | null;
  };
}

/** An operator the owner can invite. */
export interface OperatorCandidate {
  id: number;
  name: string;
  avatar_url: string | null;
  rating_avg: number;
  rating_count: number;
  experience_years: number | null;
  min_rate_per_ha: number | null;
  machine_types: string[];
  distance_km: number;
}

export interface OperatorCandidates {
  data: OperatorCandidate[];
  suggested_rate_per_ha: number | null;
  live_invite: OperatorInvite | null;
}

/** One of my tractors that fits a nearby job. */
export interface MatchingTractor {
  id: number;
  name: string;
  rate: number | null;
  distance_km: number;
  /** At least one day of the window is still open. */
  free: boolean;
  /** Days already committed inside the window. */
  busy?: { start: string; end: string }[];
  /** Whole days the area takes this tractor (at least 1). */
  days_needed?: number;
  /** The first run of free days for the work: what the offer form starts with. */
  suggested_start?: string | null;
  suggested_end?: string | null;
}

/** An owner's offer on a tractor job. */
export interface JobOffer {
  id: number;
  booking_id: number;
  status: "pending" | "accepted" | "declined" | "withdrawn" | "expired";
  price_per_ha: number;
  start_date: string;
  end_date: string;
  self_operated: boolean;
  note: string | null;
  total_price: number | null;
  outside_range: boolean;
  provider?: User | null;
  equipment: (Omit<JobTractor, "plate_number"> & { photos: string[] }) | null;
  created_at: string | null;
}

export interface Payment {
  id: number;
  booking_id: number;
  /** Admin lists: the order and the people behind the payment. */
  booking?: { id: number; reference: string; status: string } | null;
  reference?: string;
  refunded_amount?: number | null;
  payer?: { id: number; name: string } | null;
  payee?: { id: number; name: string } | null;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: string;
  /** What the charge was for (booking_payment | listing_premium | ai_subscription …). */
  purpose?: string | null;
  provider?: string | null;
  /** Redirect providers (United Payment): the hosted page to send the buyer to. */
  checkout_url?: string | null;
  provider_reference: string | null;
  paid_at: string | null;
  processed_at?: string | null;
  refunded_at: string | null;
  created_at: string;
  /** The escrow's split (tractor jobs: operator / commission / owner). */
  commission_amount?: number | null;
  payout_amount?: number | null;
  operator_payout_amount?: number | null;
  /** Cash tractor jobs: the owner owes us `commission_amount`. */
  commission_owed?: boolean;
  /** A bank transfer: our account the farmer sends it to. */
  bank_details?: BankDetails | null;
}

/** Our account for tractor-job bank transfers (admin contact settings). */
export interface BankDetails {
  bank_name: string | null;
  bank_iban: string | null;
  bank_recipient: string | null;
  bank_voen: string | null;
}

export interface Notification {
  id: string;
  type: string;
  title: string | null;
  body: string | null;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface Message {
  id: number;
  conversation_id: number;
  /** Loaded on message endpoints; may be absent on lean payloads. */
  sender?: User;
  sender_id: number;
  body: string;
  attachment_url: string | null;
  created_at: string;
}

export interface SupportMessage {
  id: number;
  support_thread_id: number;
  sender?: User;
  sender_id: number;
  body: string | null;
  attachment_url?: string | null;
  created_at: string;
}

export interface SupportThread {
  id: number;
  user?: User;
  status: "open" | "resolved";
  resolved_at?: string | null;
  rating?: number | null;
  feedback?: string | null;
  last_message_at: string | null;
  unread_count: number;
  latest_message?: SupportMessage | null;
  messages?: SupportMessage[];
}

export interface Conversation {
  id: number;
  /** Set when the conversation is tied to a booking; null for ad-hoc threads. */
  booking_id: number | null;
  subject: string | null;
  last_message_at: string | null;
  /** The newest message, for the list's preview line (list endpoint). */
  last_message?: { body: string | null; has_attachment: boolean; sender_id: number; created_at: string | null } | null;
  /** Messages the signed-in user hasn't read yet. */
  unread_count?: number;
  /** Present when participants are eager-loaded (list + show). */
  participants?: User[];
  /** Present only on the show endpoint (full thread). */
  messages?: Message[];
}

// ---- FermachiAI assistant ----

export type AiRole = "user" | "assistant";

/** A single turn in a FermachiAI conversation. */
export interface AiMessage {
  id: number;
  role: AiRole;
  content: string;
  /** Image the farmer attached to ask about (hosted URL), user messages only. */
  attachment_url?: string | null;
  /** Köməkçi's cards under a reply (order draft, job status, cancel draft). */
  cards?: AiCard[];
  created_at: string;
}

/** What a Köməkçi card shows about a job or an order. */
export interface AiCardJob {
  id?: number;
  reference?: string | null;
  service: { slug: string | null; name: string | null };
  stage?: string;
  farm: { id: number; name: string } | null;
  place?: string | null;
  hectares: number;
  window_start: string | null;
  window_end: string | null;
  start_date?: string | null;
  end_date?: string | null;
  price_per_ha: number | null;
  total: number | null;
  operator?: string | null;
  tractor?: string | null;
}

/** An order or cancel card's live state (`pending` until tapped). */
export type AiActionStatus = "pending" | "done" | "failed" | "expired";

export type AiCard =
  /** Answer buttons: tapping one sends its text. */
  | { type: "choices"; options: string[] }
  | (AiCardJob & { type: "job" })
  | (AiCardJob & { type: "order"; action_id?: string; needs_place?: boolean; notes?: string | null; status?: AiActionStatus; result?: { booking_id?: number; message?: string } | null })
  | (AiCardJob & { type: "cancel"; action_id: string; fee: number | null; status?: AiActionStatus; result?: { booking_id?: number; message?: string } | null });

/** The member's Köməkçi access (GET /ai/plan). */
export interface AiPlan {
  access: "trial" | "pro" | "none";
  until: string | null;
  can_start_trial: boolean;
  trial_days: number;
  price: number;
  first_price: number;
  next_price: number;
  subscription: { status: "active" | "past_due" | "canceled" | "expired"; renews: boolean; card: string | null; period_end: string | null } | null;
}

/**
 * A saved FermachiAI chat. The title auto-sets from the first user message.
 * `messages` is only present on the show endpoint (full thread).
 */
export interface AiConversation {
  id: number;
  title: string | null;
  last_message_at: string | null;
  created_at: string;
  message_count: number;
  /** Present only on GET /ai/conversations/{id}. */
  messages?: AiMessage[];
}

export interface Paginated<T> {
  data: T[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    path: string;
    per_page: number;
    to: number | null;
    total: number;
  };
}

export interface Envelope<T> {
  data: T;
}

export type LegalSlug = "terms" | "privacy";

/** One numbered point of a legal document. */
export interface LegalSection {
  heading: string;
  body: string; // sanitized HTML
}

/** A Privacy Policy / Terms of Service document for one locale. Edited as an
 *  intro + ordered points; `body` is the derived, rendered HTML (public pages). */
export interface LegalDoc {
  slug: LegalSlug;
  locale: "az" | "en" | "ru";
  title: string;
  intro: string | null;
  sections: LegalSection[];
  body: string;
  updated_at: string | null;
}

/** What the admin editor sends per locale when saving a document. */
export interface LegalDocInput {
  title: string;
  intro: string | null;
  sections: LegalSection[];
}

/** Supported social platforms for the contact block (one of these per link). */
export type SocialPlatform =
  | "instagram"
  | "facebook"
  | "whatsapp"
  | "telegram"
  | "tiktok"
  | "youtube"
  | "linkedin"
  | "x"
  | "website";

/** One social link: a known platform + its URL. */
export interface SocialLink {
  platform: string;
  url: string;
}

/** The site-wide contact block (footer/contact page). All fields nullable. */
/** GET /admin/users/{id} — profile + activity aggregates + recent bookings. */
export interface AdminUserDetail {
  data: User;
  stats: {
    farms: number;
    listings: number;
    orders_placed: number;
    jobs_taken: number;
    completed: number;
    spent: number;
    earned: number;
  };
  /** The member's actual farms, so an admin can see which fields and where. */
  farms: Farm[];
  // A nested resource collection serializes as a plain array (the `data`
  // wrapper is only added for a top-level resource response).
  recent_bookings: Booking[];
  /** Their machines, for the admin to check or correct. */
  equipment?: Equipment[];
}

export interface ContactSettings {
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
  address: string | null;
  socials: SocialLink[];
  bank_name?: string | null;
  bank_iban?: string | null;
  bank_recipient?: string | null;
  bank_voen?: string | null;
}

/** What the admin editor sends when saving the contact block. */
export interface ContactSettingsInput {
  phone?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  address?: string | null;
  socials: SocialLink[];
  bank_name?: string | null;
  bank_iban?: string | null;
  bank_recipient?: string | null;
  bank_voen?: string | null;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface AdminStats {
  users?: {
    /** Live accounts only: excludes suspended and deleted. */
    total?: number;
    members?: number;
    /** Active admins across the whole table, not just the page on screen. */
    admins?: number;
    providers?: number;
    /** Suspended but not deleted. */
    suspended?: number;
    /** Suspended or deleted, i.e. what the "Inactive" tab holds. */
    inactive?: number;
    /** Staff and test accounts, left out of every other figure. */
    test?: number;
  };
  listings?: {
    total?: number;
    available?: number;
    pending_approval?: number;
    by_type?: Record<string, number>;
  };
  bookings?: {
    total?: number;
    pending?: number;
    accepted?: number;
    in_progress?: number;
    completed?: number;
    cancelled?: number;
    by_kind?: Record<string, number>;
  };
  payments?: {
    completed_total?: number;
    pending_total?: number;
    /** Cash tractor jobs done: the commission owners owe us. */
    commission_owed_total?: number;
  };
  /** Farming-sector distribution by number of farms, most-used first. */
  sectors?: Array<{ slug: string; name: string; icon: string | null; farms: number }>;
  // Backend shape may evolve – accept anything else.
  [key: string]: unknown;
}

/** GET /admin/stats/traffic – one navigable period of visits + live visitors. */
export interface AdminTraffic {
  granularity: "hour" | "day" | "week" | "month" | "year";
  timezone: string;
  period: {
    start: string; // Y-m-d
    end: string; // Y-m-d, inclusive last day
    prev_date: string; // anchor for the ‹ arrow
    next_date: string; // anchor for the › arrow
    has_next: boolean;
  };
  live: { total: number; by_platform: Record<string, number> };
  series: Array<{ bucket: string; visits: number; visitors: number; listing_views: number }>;
  totals: { visits: number; visitors: number; listing_views: number };
  /** The equally-sized period before this one (for delta chips). */
  prev: { visits: number; visitors: number; listing_views: number };
  by_platform: Record<string, number>;
}

/** GET /admin/stats/visitors – one session start in the visit log. */
export interface AdminVisitor {
  id: number;
  at: string;
  platform: string | null;
  device: string;
  os: string;
  /** Opened inside another app's browser (a WhatsApp/Instagram link). */
  in_app: boolean;
  stayed_seconds: number;
  listing_views: number;
  user: { id: number; name: string } | null;
}

/** GET /admin/stats/listings – one row of the per-listing funnel table. */
export interface AdminListingStat {
  id: number;
  title: string;
  type: string;
  status: string;
  approval_status: string;
  price: number | null;
  price_unit: string | null;
  currency: string | null;
  photo_url: string | null;
  provider: { id: number; name: string } | null;
  views: number;
  /** Distinct visitors, so a reload is not read as new demand. */
  viewers: number;
  source?: ListingSource;
  orders: number;
  completed: number;
  conversion: number | null;
}

// ---- Admin work inbox & action log ----

export interface ModerationQueue {
  position: number;
  total: number;
  prev_id: number | null;
  next_id: number | null;
}

export interface AdminInboxCounts {
  listings_pending: number;
  support_awaiting: number;
  bookings_attention: number;
  auctions_attention: number;
  /** Owners and operators waiting for approval. */
  approvals_pending: number;
  total: number;
}

/** One tractor in an approval row, as the owner entered it. */
export interface ApprovalTractor {
  id: number;
  name: string;
  make: string | null;
  model: string | null;
  year: number | null;
  horsepower: number | null;
  plate_number: string | null;
  serial_number: string | null;
  photo_url: string | null;
  notes: string | null;
  is_active?: boolean;
  approval_status?: EquipmentApproval | null;
  approval_reason?: string | null;
  has_texpasport?: boolean;
  has_texpasport_back?: boolean;
}

/** One account's tractor side, as admins review it. */
export interface TractorAccount {
  user: User;
  tractor_strikes: number;
  /** Every tractor of the account (also operator-only accounts). */
  tractor_list?: ApprovalTractor[];
  /** The person's ID card, also when the owner side is off. */
  has_id_document?: boolean;
  owner: {
    status: ApprovalState;
    kind: OwnerKind | null;
    business_name: string | null;
    voen: string | null;
    fin: string | null;
    has_id_document: boolean;
    drives_self: boolean;
    tractors: number;
    /** Tractors waiting for the admin's check. */
    tractors_pending?: number;
    /** Each tractor as the owner entered it, to check before approving. */
    tractor_list?: ApprovalTractor[];
    reviewed_at: string | null;
    rejection_reason: string | null;
    submitted_at: string | null;
  } | null;
  operator: {
    status: ApprovalState;
    profile: (OperatorProfile & { machine_types?: Category[] }) | null;
    has_licence_document: boolean;
    reviewed_at: string | null;
    rejection_reason: string | null;
    submitted_at: string | null;
  } | null;
}

export interface AdminInbox {
  counts: AdminInboxCounts;
  listings: Listing[];
  support: SupportThread[];
  bookings: Booking[];
  auctions: Auction[];
  sales: AuctionEvent[];
  approvals: TractorAccount[];
}

export interface AdminActivity {
  id: number;
  action: string;
  actor: { id: number; name: string; avatar_url: string | null } | null;
  subject: { type: string; id: number | null; label: string | null };
  meta: Record<string, unknown>;
  created_at: string;
}

/** One work in an owner's planning view: economics per ha and demand by month (index 0 = January). */
export interface PlanningService {
  category_id: number;
  slug: string;
  name: string;
  reference_price_per_ha: number;
  my_price_per_ha: number | null;
  price_per_ha: number;
  fuel_l_per_ha: number;
  fuel_cost_per_ha: number;
  operator_per_ha: number;
  commission_per_ha: number;
  net_per_ha: number;
  demand: { open: number[]; won_by_others: number[]; mine: number[]; last_year: number[] };
}

/** One of my tractors: monthly capacity and booked hectares (index 0 = January). */
export interface PlanningTractor {
  id: number;
  name: string;
  make: string | null;
  model: string | null;
  horsepower: number | null;
  ha_per_day: number;
  ha_per_day_estimated: boolean;
  capacity_per_month: number;
  booked: number[];
}

export interface OwnerPlanning {
  year: number;
  fuel_price_per_l: number;
  commission_rate: number;
  working_days_per_month: number;
  services: PlanningService[];
  tractors: PlanningTractor[];
}

/** Admin: Köməkçi usage, free weeks, Pro and its revenue. */
export interface AdminAiSummary {
  users: number;
  trials: { started: number; last_7_days: number; active: number };
  pro: { active: number; cancelling: number; past_due: number; ended: number };
  revenue: { total: number; this_month: number };
  questions: { last_7_days: number; last_30_days: number };
  recent_payments: Payment[];
}

/** Admin: one member who has used Köməkçi. */
export interface AdminAiUser {
  id: number;
  name: string;
  phone: string | null;
  access: "trial" | "pro" | "none";
  trial_started_at: string | null;
  until: string | null;
  subscription: { status: string; masked_pan: string | null; renews: boolean; period_end: string | null } | null;
  questions_total: number;
  questions_7d: number;
  last_question_at: string | null;
  paid: number;
}
