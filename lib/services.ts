import "server-only";
import { apiFetch, apiFetchPublic, apiUpload } from "./api";
import type {
  Auction,
  AuctionBid,
  AuctionEvent,
  BidOutcome,
  SaleMode,
  AdminListingStat,
  AdminStats,
  AdminTraffic,
  AdminActivity,
  AdminInbox,
  AdminAiSummary,
  AdminAiUser,
  AdminInboxCounts,
  AdminUserDetail,
  OperatorProfile,
  JobOffer,
  OperatorCandidates,
  OperatorInvite,
  TractorCatalog,
  TractorAccount,
  OwnerPlanning,
  TractorService,
  AdminVisitor,
  AiConversation,
  AiActionStatus,
  AiPlan,
  Banner,
  BannerInput,
  Booking,
  Category,
  ContactSettings,
  ContactSettingsInput,
  Conversation,
  Envelope,
  CrewList,
  CrewMember,
  Equipment,
  Farm,
  GeoJSONPolygon,
  LegalDoc,
  LegalDocInput,
  LegalSlug,
  Listing,
  ListingStatus,
  ListingType,
  Message,
  Notification,
  Paginated,
  Payment,
  PriceUnit,
  Sector,
  SupportMessage,
  SupportThread,
  User,
  ListingContact,
  Weather,
} from "./api-types";
import type { City } from "./cities";

// ---- Catalog (public) ----
export async function listCategories(type?: ListingType) {
  const r = await apiFetchPublic<{ data: Category[] }>("/categories", {
    query: type ? { type } : undefined,
    // The catalog rarely changes – cache it for an hour instead of refetching
    // on every render of the book / discovery pages.
    next: { revalidate: 3600 },
  });
  return r.data;
}
/** Cities and districts a listing can be placed in. Static data, so cached for a day. */
export async function listCities() {
  const r = await apiFetchPublic<{ data: City[] }>("/cities", { next: { revalidate: 86400 } });
  return r.data;
}
export async function getCategory(id: number) {
  const r = await apiFetchPublic<Envelope<Category>>(`/categories/${id}`);
  return r.data;
}
/** Production sectors shown as picker cards in the registration wizard. */
export async function listSectors() {
  const r = await apiFetchPublic<{ data: Sector[] }>("/sectors", {
    next: { revalidate: 3600 },
  });
  return r.data;
}

// ---- Listing discovery (public) ----
export interface ListingSearch {
  segment?: string;
  type?: ListingType;
  category_id?: number;
  q?: string;
  lat?: number;
  lng?: number;
  radius_km?: number;
  min_hp?: number;
  per_page?: number;
  [key: string]: string | number | undefined;
}
export async function searchListings(params: ListingSearch = {}) {
  return apiFetchPublic<Paginated<Listing>>("/listings", { query: params });
}
export async function getListing(id: number) {
  const r = await apiFetchPublic<Envelope<Listing>>(`/listings/${id}`);
  return r.data;
}

/**
 * Seller contact details for an imported listing.
 *
 * Its own request on purpose: fetching this during the page render would put
 * the numbers into the server-rendered HTML, which is exactly what the separate
 * endpoint exists to avoid. Call it only when someone asks to see them.
 */
export async function getListingContact(id: number) {
  const r = await apiFetchPublic<Envelope<ListingContact>>(`/listings/${id}/contact`);
  return r.data;
}

/** Page/filter params shared by the authenticated list endpoints. */
export type ListQuery = Record<string, string | number | undefined>;

// ---- Farms ----
export async function listFarms(query?: ListQuery) {
  return apiFetch<Paginated<Farm>>("/farms", { query });
}
export async function getFarm(id: number) {
  const r = await apiFetch<Envelope<Farm>>(`/farms/${id}`);
  return r.data;
}
export async function createFarm(
  body: Partial<Farm> & {
    latitude: number;
    longitude: number;
    /** Optional: the backend accepts a null/absent size (point-only farms). */
    size_hectares?: number | null;
    name: string;
    boundary?: GeoJSONPolygon | null;
    /** Production sectors picked in the registration wizard. */
    sector_ids?: number[];
  },
) {
  return apiFetch<Envelope<Farm>>("/farms", { method: "POST", body });
}
export async function updateFarm(
  id: number,
  body: Partial<Farm> & { boundary?: GeoJSONPolygon | null },
) {
  return apiFetch<Envelope<Farm>>(`/farms/${id}`, { method: "PUT", body });
}
export async function deleteFarm(id: number) {
  return apiFetch<void>(`/farms/${id}`, { method: "DELETE" });
}

// ---- Equipment / machinery ----
export interface EquipmentBody {
  name: string;
  serial_number?: string | null;
  /** Equipment type as a rental category id; omit/null for "Other". */
  category_id?: number | null;
  type_other?: string | null;
  /** Service category ids this machine can perform. */
  function_ids?: number[];
  notes?: string | null;
  // Tractor details; `services` (works with rates) replaces function_ids when sent.
  make?: string | null;
  model?: string | null;
  year?: number | null;
  horsepower?: number | null;
  plate_number?: string | null;
  base_lat?: number | null;
  base_lng?: number | null;
  service_radius_km?: number | null;
  services?: { category_id: number; price_per_ha?: number | null; ha_per_day?: number | null }[];
  /** Tractors: a private path from uploadDocument; omit to keep the one on file. */
  texpasport?: string | null;
  texpasport_back?: string | null;
}

// ---- Tractor side (FLOWS.md "Traktor işi") ----
/** The tractor works with reference prices, plus platform terms. */
export async function getTractorCatalog() {
  return apiFetch<TractorCatalog>("/tractor-services");
}
/** Become (or update) a Texnika sahibi; goes to an admin for approval. */
export interface OwnerProfileBody {
  kind: "company" | "person";
  business_name?: string | null;
  voen?: string | null;
  fin?: string | null;
  /** A path from uploadDocument; omit to keep the one on file. */
  id_document?: string | null;
  drives_self: boolean;
  licence_document?: string | null;
  /** Required when they drive themselves. */
  licence_number?: string | null;
}
export async function submitOwnerProfile(body: OwnerProfileBody) {
  const r = await apiFetch<Envelope<User>>("/owner-profile", { method: "PUT", body });
  return r.data;
}
export async function getOperatorProfile() {
  const r = await apiFetch<{ data: OperatorProfile | null }>("/operator-profile");
  return r.data;
}
export interface OperatorProfileBody {
  experience_years?: number | null;
  licence_number?: string | null;
  /** A private upload (uploadDocument); older profiles kept a public URL. */
  licence_document?: string | null;
  licence_photo_url?: string | null;
  bio?: string | null;
  radius_km?: number | null;
  is_available?: boolean;
  min_rate_per_ha?: number | null;
  machine_type_ids: number[];
}
export async function saveOperatorProfile(body: OperatorProfileBody) {
  return apiFetch<{ data: OperatorProfile; user: User }>("/operator-profile", { method: "PUT", body });
}
// ---- Tractor jobs (FLOWS.md "Traktor işi") ----
export interface TractorJobBody {
  category_id: number;
  farm_id?: number | null;
  location_lat?: number | null;
  location_lng?: number | null;
  /** A place that isn't a saved farm: its name and, optionally, the field drawn on the map. */
  location_address?: string | null;
  location_boundary?: GeoJSONPolygon | null;
  hectares: number;
  window_start: string;
  window_end: string;
  price_min_per_ha?: number | null;
  price_max_per_ha?: number | null;
  notes?: string | null;
}
export async function createTractorJob(body: TractorJobBody) {
  const r = await apiFetch<Envelope<Booking>>("/tractor-jobs", { method: "POST", body });
  return r.data;
}
/**
 * Every open job for the tractor side, each with `can_take` (else why not),
 * and the works of jobs in reach that none of my tractors does (to add).
 */
export async function getNearbyJobs(query?: { category_id?: number; month?: string }) {
  const r = await apiFetch<{ data: Booking[]; meta?: { missed_works?: MissedWork[] } }>("/tractor-jobs/nearby", { query });
  return { jobs: r.data, missedWorks: r.meta?.missed_works ?? [] };
}
export type MissedWork = { id: number; name: string; slug: string; jobs: number };
/** Take an open job: first come, first served (409 when someone was first). */
export async function takeJob(jobId: number, equipmentId?: number) {
  const r = await apiFetch<Envelope<Booking>>(`/tractor-jobs/${jobId}/take`, { method: "POST", body: equipmentId ? { equipment_id: equipmentId } : {} });
  return r.data;
}
export async function getJobOffers(jobId: number) {
  const r = await apiFetch<{ data: JobOffer[] }>(`/tractor-jobs/${jobId}/offers`);
  return r.data;
}
export interface JobOfferBody {
  equipment_id: number;
  price_per_ha: number;
  start_date: string;
  end_date: string;
  self_operated?: boolean;
  note?: string | null;
}
export async function sendJobOffer(jobId: number, body: JobOfferBody) {
  const r = await apiFetch<Envelope<JobOffer>>(`/tractor-jobs/${jobId}/offers`, { method: "POST", body });
  return r.data;
}
export async function updateJobOffer(id: number, body: JobOfferBody) {
  const r = await apiFetch<Envelope<JobOffer>>(`/job-offers/${id}`, { method: "PATCH", body });
  return r.data;
}
export async function withdrawJobOffer(id: number) {
  return apiFetch<Envelope<JobOffer>>(`/job-offers/${id}/withdraw`, { method: "PATCH" });
}
export async function acceptJobOffer(id: number) {
  const r = await apiFetch<Envelope<Booking>>(`/job-offers/${id}/accept`, { method: "PATCH" });
  return r.data;
}
export async function proposeJobDates(jobId: number, start_date: string, end_date: string) {
  return apiFetch<Envelope<Booking>>(`/tractor-jobs/${jobId}/propose-dates`, { method: "PATCH", body: { start_date, end_date } });
}
export async function agreeJobDates(jobId: number) {
  return apiFetch<Envelope<Booking>>(`/tractor-jobs/${jobId}/agree-dates`, { method: "PATCH" });
}
// ---- Operator hire ----
export async function getJobOperators(jobId: number) {
  return apiFetch<OperatorCandidates>(`/tractor-jobs/${jobId}/operators`);
}
/** Invite an operator at a pay per hectare; inviting yourself assigns you. */
export async function inviteOperator(jobId: number, operator_id: number, rate_per_ha: number | null) {
  return apiFetch<unknown>(`/tractor-jobs/${jobId}/invites`, { method: "POST", body: { operator_id, rate_per_ha } });
}
export async function listOperatorInvites() {
  const r = await apiFetch<{ data: OperatorInvite[] }>("/operator-invites");
  return r.data;
}
export async function respondToInvite(id: number, action: "accept" | "decline" | "cancel") {
  const r = await apiFetch<Envelope<OperatorInvite>>(`/operator-invites/${id}/${action}`, { method: "PATCH" });
  return r.data;
}
export async function withdrawAsOperator(jobId: number) {
  return apiFetch<unknown>(`/tractor-jobs/${jobId}/operator/withdraw`, { method: "PATCH" });
}
/** The owner's year: demand near their tractors, capacity, economics. */
export async function getOwnerPlanning(year?: number) {
  const r = await apiFetch<Envelope<OwnerPlanning>>("/owner/planning", { query: { year } });
  return r.data;
}
export async function listEquipment(query?: ListQuery) {
  return apiFetch<Paginated<Equipment>>("/equipment", { query });
}
export async function getEquipment(id: number) {
  const r = await apiFetch<Envelope<Equipment>>(`/equipment/${id}`);
  return r.data;
}
export async function createEquipment(body: EquipmentBody) {
  return apiFetch<Envelope<Equipment>>("/equipment", { method: "POST", body });
}
export async function updateEquipment(id: number, body: EquipmentBody) {
  return apiFetch<Envelope<Equipment>>(`/equipment/${id}`, { method: "PUT", body });
}
export async function deleteEquipment(id: number) {
  return apiFetch<void>(`/equipment/${id}`, { method: "DELETE" });
}
/** An operator leaves a company tractor ("Tərk et"). */
export async function leaveEquipment(id: number) {
  return apiFetch<void>(`/equipment/${id}/assignment`, { method: "DELETE" });
}

// ---- Crew: a company's operators (FLOWS.md "Şirkət operatorları") ----
export async function getCrew() {
  return apiFetch<CrewList>("/crew");
}
export async function lookupCrewPhone(phone: string) {
  return apiFetch<{ exists: boolean; name: string | null }>("/crew/lookup", { query: { phone } });
}
export type CrewAssign = { equipment_ids: number[] } | { all: true };
export async function addCrewMember(body: { phone: string; name?: string } & CrewAssign) {
  const r = await apiFetch<Envelope<CrewMember>>("/crew", { method: "POST", body });
  return r.data;
}
export async function updateCrewMember(id: number, body: CrewAssign) {
  const r = await apiFetch<Envelope<CrewMember>>(`/crew/${id}`, { method: "PUT", body });
  return r.data;
}
export async function removeCrewMember(id: number) {
  return apiFetch<void>(`/crew/${id}`, { method: "DELETE" });
}

// ---- Bookings & orders ----
export async function listBookings(query?: ListQuery) {
  return apiFetch<Paginated<Booking>>("/bookings", { query });
}
export async function getBooking(id: number) {
  const r = await apiFetch<Envelope<Booking>>(`/bookings/${id}`);
  return r.data;
}
export interface CreateBookingBody {
  /** Optional: omit to post an open request bound to a category instead. */
  listing_id?: number | null;
  /** Required for open requests (no listing). */
  category_id?: number | null;
  farm_id?: number | null;
  scheduled_for?: string | null;
  quantity?: number | null;
  estimated_hectares?: number | null;
  estimated_hours?: number | null;
  location_lat?: number | null;
  location_lng?: number | null;
  location_address?: string | null;
  /** Goods only: collect it, or the seller delivers (to the farm or pin). */
  delivery_method?: "pickup" | "seller_delivery" | null;
  notes?: string | null;
}
export async function createBooking(body: CreateBookingBody) {
  return apiFetch<Envelope<Booking>>("/bookings", { method: "POST", body });
}
/** Post an open request (a booking with no listing, surfaced to nearby providers). */
export async function createOpenRequest(
  body: Omit<CreateBookingBody, "listing_id"> & { category_id: number },
) {
  return apiFetch<Envelope<Booking>>("/bookings", { method: "POST", body });
}

// ---- Open requests (provider side) ----
export interface OpenRequestSearch {
  /** Omit lat/lng to get ALL open requests (newest-first). Pass both to sort/filter by distance. */
  lat?: number;
  lng?: number;
  radius_km?: number;
  category_id?: number;
  per_page?: number;
  [key: string]: string | number | undefined;
}
/**
 * Open requests. With no lat/lng the backend returns ALL open requests (newest-first);
 * passing lat/lng (and an optional radius) sorts/filters by distance. Excludes the
 * caller's own requests.
 */
export async function listOpenRequests(params: OpenRequestSearch = {}) {
  return apiFetch<Paginated<Booking>>("/requests/open", { query: params });
}
/** Claim an open request: you become the provider, a conversation is created. */
export async function claimBooking(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/claim`, { method: "PATCH" });
}
export async function cancelBooking(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/cancel`, { method: "PATCH" });
}
export async function acceptBooking(
  id: number,
  body: { quoted_price?: number | null; scheduled_for?: string | null } = {},
) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/accept`, { method: "PATCH", body });
}
export async function declineBooking(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/decline`, { method: "PATCH" });
}
export async function startBooking(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/start`, { method: "PATCH" });
}
/** Propose (or counter-propose) new terms – price, a new time, or both. */
export async function proposeBookingPrice(
  id: number,
  body: { price?: number | null; scheduled_for?: string | null },
) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/propose-price`, { method: "PATCH", body });
}
/** Agree to the counterparty's current proposal – locks price + applies any new time. */
export async function agreeBookingPrice(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/agree-price`, { method: "PATCH" });
}
/** Leave a review (1–5 + optional comment) on a completed booking – once per user. */
export async function reviewBooking(id: number, body: { rating: number; comment?: string; reviewee_id?: number }) {
  return apiFetch(`/bookings/${id}/review`, { method: "POST", body });
}
/** Provider backs out before work starts (open request reopens; direct booking declines). */
export async function withdrawBooking(id: number, reason?: string) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/withdraw`, { method: "PATCH", body: { reason } });
}
/** The bill is the pre-agreed price – completion only records actuals. */
export async function completeBooking(
  id: number,
  body: { actual_hectares?: number | null; actual_hours?: number | null; quantity?: number | null; completion_notes?: string | null } = {},
) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/complete`, { method: "PATCH", body });
}
/** Customer confirms the job is done → releases the held escrow to the provider. */
export async function confirmBookingDone(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/confirm-done`, { method: "PATCH" });
}

// ---- Provider listings ----
export async function listProviderListings(query?: ListQuery) {
  return apiFetch<Paginated<Listing>>("/provider/listings", { query });
}
export async function getProviderListing(id: number) {
  const r = await apiFetch<Envelope<Listing>>(`/provider/listings/${id}`);
  return r.data;
}
export interface ProviderListingBody {
  category_id: number;
  type: ListingType;
  title: string;
  description?: string | null;
  status?: ListingStatus | null;
  price?: number | null;
  price_unit?: PriceUnit | null;
  currency?: string | null;
  city?: string | null;
  current_lat?: number | null;
  current_lng?: number | null;
  service_radius_km?: number | null;
  quantity_available?: number | null;
  unit?: string | null;
  photo_url?: string | null;
  photo_urls?: string[];
  /** The uncropped source behind each photo, so a crop stays undoable. */
  photo_originals?: string[];
  video_url?: string | null;
  attributes?: Record<string, unknown> | null;
  /** fixed (default) or auction; the auction block is required in auction mode. */
  sale_mode?: SaleMode;
  /** reparable | parts | scrap; required on an auction lot. */
  lot_grade?: string | null;
  auction?: {
    starting_price: number;
    reserve_price?: number | null;
    buy_now_price?: number | null;
    /** File the lot into a dated sale; it then closes when the sale does. */
    event_id?: number | null;
    duration_days?: number | null;
    scheduled_start_at?: string | null;
  } | null;
}
export async function createProviderListing(body: ProviderListingBody) {
  return apiFetch<Envelope<Listing>>("/provider/listings", { method: "POST", body });
}
export async function updateProviderListing(id: number, body: ProviderListingBody) {
  return apiFetch<Envelope<Listing>>(`/provider/listings/${id}`, { method: "PUT", body });
}
export async function deleteProviderListing(id: number) {
  return apiFetch<void>(`/provider/listings/${id}`, { method: "DELETE" });
}
/** Pay the monthly fee to promote a listing to the top of discovery. */
export async function makeListingPremium(id: number) {
  return apiFetch<Envelope<Listing>>(`/provider/listings/${id}/premium`, { method: "POST", body: {} });
}

// ---- Auctions (Hərrac) ----
export interface AuctionSearch {
  status?: "live" | "scheduled" | "ended" | "all";
  segment?: string;
  category_id?: number;
  /** Only lots in one sale. */
  event_id?: number;
  /** reparable | parts | scrap. */
  grade?: string;
  /** Only lots that can still be taken outright. */
  buy_now?: number;
  q?: string;
  sort?: "ending_soon" | "newest" | "price_asc" | "price_desc";
  per_page?: number;
  page?: number;
  [key: string]: string | number | undefined;
}
/** Public catalogue. Goes through apiFetch so a signed-in viewer gets their
 *  viewer fields (am_leading…) while a guest still gets the public shape. */
export async function listAuctions(params: AuctionSearch = {}) {
  return apiFetch<Paginated<Auction>>("/auctions", { query: params });
}
export async function getAuction(id: number) {
  const r = await apiFetch<Envelope<Auction>>(`/auctions/${id}`);
  return r.data;
}
export async function listAuctionBids(id: number, page = 1, perPage = 30) {
  return apiFetch<Paginated<AuctionBid>>(`/auctions/${id}/bids`, { query: { page, per_page: perPage } });
}
/** Name the most you will pay; the engine bids the minimum needed to lead. */
export async function placeBid(id: number, maxAmount: number) {
  return apiFetch<Envelope<Auction> & { outcome: BidOutcome }>(`/auctions/${id}/bids`, {
    method: "POST",
    body: { max_amount: maxAmount },
  });
}
export async function watchAuction(id: number) {
  const r = await apiFetch<Envelope<Auction>>(`/auctions/${id}/watch`, { method: "POST", body: {} });
  return r.data;
}
export async function unwatchAuction(id: number) {
  const r = await apiFetch<Envelope<Auction>>(`/auctions/${id}/watch`, { method: "DELETE" });
  return r.data;
}
export type MyAuctionsRole = "selling" | "bidding" | "watching";
export async function listMyAuctions(role: MyAuctionsRole, query?: ListQuery) {
  return apiFetch<Paginated<Auction>>("/me/auctions", { query: { role, ...query } });
}
export async function cancelAuction(id: number, reason?: string) {
  const r = await apiFetch<Envelope<Auction>>(`/auctions/${id}/cancel`, { method: "PATCH", body: { reason } });
  return r.data;
}
export async function acceptAuctionReserve(id: number) {
  const r = await apiFetch<Envelope<Auction>>(`/auctions/${id}/accept-reserve`, { method: "PATCH", body: {} });
  return r.data;
}
export async function declineAuctionReserve(id: number) {
  const r = await apiFetch<Envelope<Auction>>(`/auctions/${id}/decline-reserve`, { method: "PATCH", body: {} });
  return r.data;
}
export interface RelistBody {
  starting_price?: number;
  reserve_price?: number | null;
  duration_days?: number;
  scheduled_start_at?: string | null;
}
export async function relistAuction(id: number, body: RelistBody = {}) {
  const r = await apiFetch<Envelope<Auction>>(`/auctions/${id}/relist`, { method: "PATCH", body });
  return r.data;
}
export async function adminListAuctions(query?: ListQuery) {
  return apiFetch<Paginated<Auction>>("/admin/auctions", { query });
}

/** Take the lot outright at the seller's price, instead of waiting for the sale. */
export async function buyAuctionNow(id: number) {
  const r = await apiFetch<Envelope<Auction>>(`/auctions/${id}/buy-now`, { method: "POST", body: {} });
  return r.data;
}

// ---- Sales (auction events) ----
export async function listAuctionEvents(params: { status?: "open" | "closed" | "all"; per_page?: number } = {}) {
  return apiFetch<Paginated<AuctionEvent>>("/auction-events", { query: params });
}
export async function getAuctionEvent(slug: string) {
  const r = await apiFetch<Envelope<AuctionEvent>>(`/auction-events/${slug}`);
  return r.data;
}
export interface EventLotSearch {
  q?: string;
  category_id?: number;
  grade?: string;
  per_page?: number;
  page?: number;
  [key: string]: string | number | undefined;
}
export async function listAuctionEventLots(slug: string, params: EventLotSearch = {}) {
  return apiFetch<Paginated<Auction>>(`/auction-events/${slug}/lots`, { query: params });
}
export async function adminListAuctionEvents(query?: ListQuery) {
  return apiFetch<Paginated<AuctionEvent>>("/admin/auction-events", { query });
}
/** What an admin sets on a sale (dates as ISO strings). */
export interface AuctionEventInput {
  title?: string;
  description?: string | null;
  location?: string | null;
  starts_at?: string;
  ends_at?: string;
  lot_interval_seconds?: number | null;
  inspection_note?: string | null;
}
export async function adminCreateAuctionEvent(body: AuctionEventInput) {
  const r = await apiFetch<Envelope<AuctionEvent>>("/admin/auction-events", { method: "POST", body });
  return r.data;
}
export async function adminUpdateAuctionEvent(id: number, body: AuctionEventInput) {
  const r = await apiFetch<Envelope<AuctionEvent>>(`/admin/auction-events/${id}`, { method: "PATCH", body });
  return r.data;
}
export async function adminPublishAuctionEvent(id: number) {
  const r = await apiFetch<Envelope<AuctionEvent>>(`/admin/auction-events/${id}/publish`, { method: "PATCH", body: {} });
  return r.data;
}

// ---- SIMA identity (required to bid) ----
export interface SimaChallenge {
  reference: string;
  expires_at: string;
  deep_link: string | null;
  code: string | null;
  verified?: boolean;
  message?: string;
}
export async function startSimaVerification() {
  return apiFetch<SimaChallenge>("/auth/sima/start", { method: "POST", body: {} });
}
export async function confirmSimaVerification(reference: string) {
  return apiFetch<Envelope<User>>("/auth/sima/confirm", { method: "POST", body: { reference } });
}

// ---- Banners (promo carousel) ----
/** Public: active banners for the dashboard carousel (empty = render nothing). */
export async function listBanners() {
  const r = await apiFetchPublic<{ data: Banner[] }>("/banners");
  return r.data;
}
/** Admin: every banner (including inactive), in carousel order. */
export async function adminListBanners() {
  const r = await apiFetch<{ data: Banner[] }>("/admin/banners");
  return r.data;
}
export async function adminCreateBanner(body: BannerInput) {
  return apiFetch<Envelope<Banner>>("/admin/banners", { method: "POST", body });
}
export async function adminUpdateBanner(id: number, body: BannerInput) {
  return apiFetch<Envelope<Banner>>(`/admin/banners/${id}`, { method: "PATCH", body });
}
export async function adminDeleteBanner(id: number) {
  return apiFetch<void>(`/admin/banners/${id}`, { method: "DELETE" });
}

// ---- Uploads ----
/** Upload an image (≤5MB) via multipart; returns the stored URL + path. */
export async function uploadImage(file: File) {
  const form = new FormData();
  form.append("file", file);
  return apiUpload<{ url: string; path: string }>("/uploads/image", form);
}
/** A private identity document (ID card, licence): only admins can open it. */
export async function uploadDocument(file: File) {
  const form = new FormData();
  form.append("file", file);
  return apiUpload<{ path: string }>("/uploads/document", form);
}
/** A short-lived link to an applicant's document (admins). */
export async function adminDocumentUrl(userId: number, kind: "id" | "licence") {
  return apiFetch<{ url: string }>(`/admin/users/${userId}/documents/${kind}`);
}
/**
 * Re-frame a picture that is already stored, into a new file.
 *
 * The rectangle is in fractions of the picture, which is what the cropper
 * reports; the server resolves the URL back to its own disk and crops there,
 * so nothing has to be downloaded into the browser and no CORS rule applies.
 */
export async function cropImage(url: string, crop: { x: number; y: number; w: number; h: number }) {
  return apiFetch<{ url: string; path: string }>("/uploads/crop", {
    method: "POST",
    body: { url, ...crop },
  });
}
export async function uploadVideo(file: File) {
  const form = new FormData();
  form.append("file", file);
  return apiUpload<{ url: string; path: string }>("/uploads/video", form);
}

// ---- Account / profile ----
export interface UpdateProfileBody {
  name?: string;
  /** Optional contact detail, not identity. Null clears it. The phone is the
   *  account identity and cannot be changed here (needs a fresh code). */
  email?: string | null;
  avatar_url?: string | null;
  region?: string | null;
  /** ISO 3166-1 alpha-2 (2 letters). */
  country?: string | null;
  locale?: string | null;
  home_lat?: number | null;
  home_lng?: number | null;
  /** Account types (Profile → Hesab növləri). */
  is_farmer?: boolean;
  is_seller?: boolean;
  is_tractor_owner?: boolean;
  is_operator?: boolean;
}
/** Update the current user's profile; returns the updated User. */
export async function updateProfile(body: UpdateProfileBody) {
  const r = await apiFetch<Envelope<User>>("/auth/profile", {
    method: "PATCH",
    body,
  });
  return r.data;
}
/** Soft-close the current account (#5). Backend guards active bookings/escrow. */
export async function deleteAccount() {
  return apiFetch<void>("/auth/account", { method: "DELETE" });
}
/** The member's own charge history, read-only (#6). */
export async function listBilling(query?: ListQuery) {
  return apiFetch<Paginated<Payment>>("/billing", { query });
}

// ---- Payments ----
export async function createPayment(
  bookingId: number,
  body: { amount: number; method: "cash" | "mobile_money" | "card" | "bank_transfer"; currency?: string; provider_reference?: string | null },
) {
  return apiFetch<Envelope<Payment>>(`/bookings/${bookingId}/payments`, {
    method: "POST",
    body: { currency: "AZN", ...body },
  });
}
export async function getPayment(id: number) {
  const r = await apiFetch<Envelope<Payment>>(`/payments/${id}`);
  return r.data;
}
/** Settle a redirect payment after the buyer returns from the hosted page. */
export async function confirmPayment(id: number) {
  const r = await apiFetch<Envelope<Payment>>(`/payments/${id}/confirm`, { method: "POST", body: {} });
  return r.data;
}
export async function refundPayment(id: number) {
  return apiFetch<Envelope<Payment>>(`/payments/${id}/refund`, { method: "POST", body: {} });
}

// ---- Notifications ----
export async function listNotifications(query?: ListQuery) {
  return apiFetch<Paginated<Notification> & { unread_count: number }>("/notifications", { query });
}
export async function markNotificationRead(id: string) {
  return apiFetch<void>(`/notifications/${id}/read`, { method: "PATCH" });
}
export async function markAllNotificationsRead() {
  return apiFetch<void>("/notifications/read-all", { method: "PATCH" });
}

// ---- Messaging (conversations + messages) ----
export async function listConversations(query?: ListQuery) {
  return apiFetch<Paginated<Conversation>>("/conversations", { query });
}
export async function getConversation(id: number) {
  const r = await apiFetch<Envelope<Conversation>>(`/conversations/${id}`);
  return r.data;
}
/** Messages in a conversation. Backend returns them newest-first, paginated. */
export async function listMessages(id: number) {
  return apiFetch<Paginated<Message>>(`/conversations/${id}/messages`);
}
export async function sendMessage(
  id: number,
  body: string,
  attachmentUrl?: string | null,
) {
  const r = await apiFetch<Envelope<Message>>(`/conversations/${id}/messages`, {
    method: "POST",
    body: { body, attachment_url: attachmentUrl ?? null },
  });
  return r.data;
}
export async function markConversationRead(id: number) {
  return apiFetch<Envelope<Conversation>>(`/conversations/${id}/read`, {
    method: "PATCH",
  });
}

// ---- Admin oversight of user-to-user conversations (read-only, #31) ----
export async function adminListConversations(query?: ListQuery) {
  return apiFetch<Paginated<Conversation>>("/admin/conversations", { query });
}
export async function adminGetConversation(id: number) {
  const r = await apiFetch<Envelope<Conversation>>(`/admin/conversations/${id}`);
  return r.data;
}
export async function adminListConversationMessages(id: number, page = 1) {
  return apiFetch<Paginated<Message>>(`/admin/conversations/${id}/messages`, { query: { page } });
}

// ---- FermachiAI assistant ----
/** Saved chats, newest activity first (backend default). */
export async function listAiConversations(query?: ListQuery) {
  return apiFetch<Paginated<AiConversation>>("/ai/conversations", { query });
}
export async function createAiConversation(title?: string) {
  const r = await apiFetch<Envelope<AiConversation>>("/ai/conversations", {
    method: "POST",
    body: title ? { title } : {},
  });
  return r.data;
}
/** Full thread (conversation + messages). */
export async function getAiConversation(id: number) {
  const r = await apiFetch<Envelope<AiConversation>>(`/ai/conversations/${id}`);
  return r.data;
}
export async function deleteAiConversation(id: number) {
  return apiFetch<void>(`/ai/conversations/${id}`, { method: "DELETE" });
}

/** Köməkçi access: trial, Pro or none, and the Pro prices. */
export async function getAiPlan() {
  const r = await apiFetch<Envelope<AiPlan>>("/ai/plan");
  return r.data;
}
export async function startAiTrial() {
  const r = await apiFetch<Envelope<AiPlan>>("/ai/plan/trial", { method: "POST", body: {} });
  return r.data;
}
/** Starts a Pro card payment; open `checkout_url` (none when already paid). */
export async function subscribeAiPro() {
  const r = await apiFetch<Envelope<Payment>>("/ai/plan/subscribe", { method: "POST", body: {} });
  return r.data;
}
export async function cancelAiPro() {
  const r = await apiFetch<Envelope<AiPlan>>("/ai/plan/cancel", { method: "POST", body: {} });
  return r.data;
}
export async function resumeAiPro() {
  const r = await apiFetch<Envelope<AiPlan>>("/ai/plan/resume", { method: "POST", body: {} });
  return r.data;
}
/** A card's Təsdiqlə: runs the order or cancellation Köməkçi prepared. */
export async function confirmAiAction(id: string) {
  const r = await apiFetch<Envelope<{ id: string; type: string; status: AiActionStatus; result: { booking_id?: number } | null }>>(
    `/ai/actions/${id}/confirm`,
    { method: "POST", body: {} },
  );
  return r.data;
}

// ---- Weather ----
/**
 * The forecast for the member's own land. Always 200: `data` is null when there
 * is no location to report on, or the provider could not be reached.
 */
export async function getWeather(at?: { lat: number; lng: number }): Promise<Weather | null> {
  const r = await apiFetch<{ data: Weather | null }>("/weather", {
    // Only consulted when the account knows of no land; a member with a farm
    // always gets the forecast for the field.
    query: at ? { lat: at.lat, lng: at.lng } : undefined,
  });
  return r.data;
}

// ---- Admin ----
type AdminQuery = Record<string, string | number | undefined>;

/** Nav badge counts. Cheap; fetched by the shell on every admin page. */
export async function adminInboxCounts() {
  const r = await apiFetch<Envelope<AdminInboxCounts>>("/admin/inbox/counts");
  return r.data;
}
// ---- Admin: tractor side ----
export async function adminTractorApprovals(type?: "owner" | "operator" | "tractor") {
  return apiFetch<{ data: TractorAccount[]; meta: { total: number } }>("/admin/tractor/approvals", { query: { type, per_page: 50 } });
}
export async function adminTractorAccount(userId: number) {
  const r = await apiFetch<Envelope<TractorAccount>>(`/admin/users/${userId}/tractor`);
  return r.data;
}
export async function adminDecideTractor(userId: number, side: "owner" | "operator", decision: "approve" | "reject", reason?: string) {
  const r = await apiFetch<Envelope<TractorAccount>>(`/admin/users/${userId}/tractor/${side}/${decision}`, { method: "PATCH", body: { reason } });
  return r.data;
}
/** Tractor approval: a short-lived link to a tractor's texpasport. */
export async function adminTexpasportUrl(equipmentId: number, side: "front" | "back" = "front") {
  return apiFetch<{ url: string }>(`/admin/equipment/${equipmentId}/texpasport${side === "back" ? "?side=back" : ""}`);
}
export async function adminDecideEquipment(equipmentId: number, decision: "approve" | "reject", reason?: string) {
  const r = await apiFetch<Envelope<Equipment>>(`/admin/equipment/${equipmentId}/${decision}`, { method: "PATCH", body: { reason } });
  return r.data;
}
/** Correct a member's machine; same fields as the owner form (no texpasport). */
export async function adminUpdateEquipment(equipmentId: number, body: EquipmentBody) {
  const r = await apiFetch<Envelope<Equipment>>(`/admin/equipment/${equipmentId}`, { method: "PUT", body });
  return r.data;
}
export async function adminTractorServices() {
  return apiFetch<{ data: TractorService[]; fuel_price_per_l: number }>("/admin/tractor/services");
}
export async function adminUpdateTractorService(
  id: number,
  body: Partial<Pick<TractorService, "reference_price_per_ha" | "fuel_l_per_ha" | "operator_rate_per_ha" | "is_active" | "image_url" | "season_months">> & {
    apply_to_open_jobs?: boolean;
  },
) {
  return apiFetch<Envelope<TractorService> & { open_jobs_updated?: number }>(`/admin/tractor/services/${id}`, { method: "PATCH", body });
}
export async function adminUpdateTractorSettings(fuel_price_per_l: number) {
  return apiFetch<{ fuel_price_per_l: number }>("/admin/tractor/settings", { method: "PUT", body: { fuel_price_per_l } });
}
/** The admin home: counts plus the first items of every queue. */
export async function adminInbox() {
  const r = await apiFetch<Envelope<AdminInbox>>("/admin/inbox");
  return r.data;
}
/** The action log (newest first). */
export async function adminActivity(query?: AdminQuery) {
  return apiFetch<Paginated<AdminActivity>>("/admin/activity", { query });
}

export async function adminListUsers(query?: AdminQuery) {
  return apiFetch<Paginated<User>>("/admin/users", { query });
}
export async function adminGetUser(id: number) {
  return apiFetch<AdminUserDetail>(`/admin/users/${id}`);
}
/** Admin: correct an account, its types and its owner / operator details. */
export interface AdminUserBody {
  name?: string;
  phone?: string;
  email?: string | null;
  region?: string | null;
  is_farmer?: boolean;
  is_tractor_owner?: boolean;
  is_operator?: boolean;
  owner?: {
    kind?: "person" | "company";
    business_name?: string | null;
    voen?: string | null;
    fin?: string | null;
    drives_self?: boolean;
  };
  operator?: {
    licence_number?: string | null;
    experience_years?: number | null;
    radius_km?: number | null;
    min_rate_per_ha?: number | null;
    machine_type_ids?: number[];
  };
}
export async function adminUpdateUser(id: number, body: AdminUserBody) {
  return apiFetch<AdminUserDetail>(`/admin/users/${id}`, { method: "PATCH", body });
}
export async function adminSuspendUser(id: number) {
  return apiFetch<void>(`/admin/users/${id}/suspend`, { method: "PATCH" });
}
export async function adminMarkTestUser(id: number, isTest: boolean) {
  return apiFetch<void>(`/admin/users/${id}/test`, { method: "PATCH", body: { is_test: isTest } });
}
export async function adminReactivateUser(id: number) {
  return apiFetch<void>(`/admin/users/${id}/reactivate`, { method: "PATCH" });
}
export async function adminRestoreUser(id: number) {
  return apiFetch<void>(`/admin/users/${id}/restore`, { method: "PATCH" });
}
export async function adminListBookings(query?: AdminQuery) {
  return apiFetch<Paginated<Booking>>("/admin/bookings", { query });
}
/** One booking, read-only, with its payments (admin booking page). */
export async function adminGetBooking(id: number) {
  // Tractor jobs also carry every offer and operator invite.
  return apiFetch<{ data: Booking; payments: Payment[]; offers?: JobOffer[]; invites?: OperatorInvite[] }>(`/admin/bookings/${id}`);
}
/** Move a tractor job to any stage, with a note both sides see. */
export async function adminChangeBookingStatus(
  id: number,
  status: "open" | "ready" | "in_progress" | "completed" | "cancelled",
  note: string,
) {
  return apiFetch<{ data: Booking }>(`/admin/bookings/${id}/status`, { method: "PATCH", body: { status, note } });
}
/** A bank transfer reached our account: held, and the job is ready. */
export async function adminPaymentReceived(paymentId: number) {
  const r = await apiFetch<Envelope<Payment>>(`/admin/payments/${paymentId}/received`, { method: "PATCH" });
  return r.data;
}
export async function adminListPayments(query?: AdminQuery) {
  return apiFetch<Paginated<Payment>>("/admin/payments", { query });
}
export async function adminAiSummary() {
  const r = await apiFetch<Envelope<AdminAiSummary>>("/admin/ai/summary");
  return r.data;
}
export async function adminAiUsers(query?: AdminQuery) {
  return apiFetch<Paginated<AdminAiUser>>("/admin/ai/users", { query });
}
export async function adminListListings(status?: string, query?: AdminQuery) {
  return apiFetch<Paginated<Listing>>("/admin/listings", {
    query: { ...(status ? { status } : {}), ...(query ?? {}) },
  });
}
export async function adminGetListing(id: number) {
  const r = await apiFetch<Envelope<Listing>>(`/admin/listings/${id}`);
  return r.data;
}
export async function adminApproveListing(id: number, opts?: { note?: string; photos?: string[]; photos_reason?: string }) {
  return apiFetch<Envelope<Listing>>(`/admin/listings/${id}/approve`, { method: "PATCH", body: opts ?? {} });
}
export async function adminRejectListing(id: number, reason?: string) {
  return apiFetch<Envelope<Listing>>(`/admin/listings/${id}/reject`, { method: "PATCH", body: { reason } });
}
/** Staff posting stock: Fermachi's own, or a member's taken by phone. */
export interface AdminListingBody extends ProviderListingBody {
  /** Omit for Fermachi's own house account. */
  provider_id?: number | null;
}
export async function adminCreateListing(body: AdminListingBody) {
  return apiFetch<Envelope<Listing>>("/admin/listings", { method: "POST", body });
}
/** How many times this lot may go to auction. Null puts it back on the house limit. */
export async function adminSetAuctionRuns(id: number, allowed: number | null) {
  return apiFetch<Envelope<Listing>>(`/admin/listings/${id}/auction-runs`, {
    method: "PATCH",
    body: { allowed },
  });
}

// ---- Legal documents (Privacy Policy + Terms of Service) ----
/** Public: the three locale rows for one document. */
export async function getLegal(slug: LegalSlug) {
  const r = await apiFetchPublic<{ data: LegalDoc[] }>(`/legal/${slug}`);
  return r.data;
}
/** Admin: every document × locale, for the editor. */
export async function adminGetLegal() {
  const r = await apiFetch<{ data: LegalDoc[] }>("/admin/legal");
  return r.data;
}
/** Admin: save all three locales of one document (intro + ordered points). */
export async function adminUpdateLegal(
  slug: LegalSlug,
  documents: Record<string, LegalDocInput>,
) {
  const r = await apiFetch<{ data: LegalDoc[] }>(`/admin/legal/${slug}`, {
    method: "PUT",
    body: { documents },
  });
  return r.data;
}

// ---- Site settings (contact block) ----
/** Public: the site contact block for the footer / contact page. */
export async function getContact() {
  const r = await apiFetchPublic<Envelope<ContactSettings>>("/settings/contact");
  return r.data;
}
/** Admin: the contact block, for the editor. */
export async function adminGetContact() {
  const r = await apiFetch<Envelope<ContactSettings>>("/admin/settings/contact");
  return r.data;
}
/** Admin: save the contact block (blank social URLs are dropped server-side). */
export async function adminUpdateContact(body: ContactSettingsInput) {
  const r = await apiFetch<Envelope<ContactSettings>>("/admin/settings/contact", {
    method: "PUT",
    body,
  });
  return r.data;
}

// Support — member side
export async function rateSupport(rating: number, feedback?: string | null) {
  const r = await apiFetch<Envelope<SupportThread>>("/support/rate", {
    method: "POST",
    body: { rating, feedback: feedback ?? null },
  });
  return r.data;
}
export async function getSupportThread() {
  const r = await apiFetch<Envelope<SupportThread>>("/support");
  return r.data;
}
export async function sendSupportMessage(body: string, attachmentUrl?: string | null) {
  const r = await apiFetch<Envelope<SupportMessage>>("/support/messages", {
    method: "POST",
    body: { body, attachment_url: attachmentUrl ?? null },
  });
  return r.data;
}

// Support — admin side
export async function adminListSupport(status?: string, query?: AdminQuery) {
  return apiFetch<Paginated<SupportThread>>("/admin/support", {
    query: { ...(status ? { status } : {}), ...(query ?? {}) },
  });
}
export async function adminGetSupportThread(id: number) {
  const r = await apiFetch<Envelope<SupportThread>>(`/admin/support/${id}`);
  return r.data;
}
export async function adminReplySupport(id: number, body: string, attachmentUrl?: string | null) {
  const r = await apiFetch<Envelope<SupportMessage>>(`/admin/support/${id}/messages`, {
    method: "POST",
    body: { body, attachment_url: attachmentUrl ?? null },
  });
  return r.data;
}
export async function adminResolveSupport(id: number) {
  const r = await apiFetch<Envelope<SupportThread>>(`/admin/support/${id}/resolve`, { method: "PATCH" });
  return r.data;
}
export async function adminStats() {
  const r = await apiFetch<Envelope<AdminStats> | AdminStats>("/admin/stats");
  // Normalize whether backend returns {data:{...}} or {...}
  return "data" in (r as object) ? (r as Envelope<AdminStats>).data : (r as AdminStats);
}

export function adminTraffic(
  granularity?: AdminTraffic["granularity"],
  date?: string,
  from?: string,
  to?: string,
) {
  return apiFetch<AdminTraffic>("/admin/stats/traffic", { query: { granularity, date, from, to } });
}

export function adminVisitors(query?: {
  from?: string;
  to?: string;
  platform?: string;
  page?: number;
  per_page?: number;
}) {
  return apiFetch<Paginated<AdminVisitor>>("/admin/stats/visitors", { query });
}

export function adminListingStats(query?: {
  sort?: "views" | "orders" | "conversion";
  days?: number;
  q?: string;
  page?: number;
  per_page?: number;
}) {
  return apiFetch<Paginated<AdminListingStat>>("/admin/stats/listings", { query });
}

// Utility: pull a flat array from either Paginated or {data}
export function pickArray<T>(r: Paginated<T> | { data: T[] }): T[] {
  return r.data ?? [];
}
