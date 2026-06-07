import "server-only";
import { apiFetch, apiFetchPublic } from "./api";
import type {
  AdminStats,
  Booking,
  Category,
  Conversation,
  Envelope,
  Farm,
  GeoJSONPolygon,
  Listing,
  ListingStatus,
  ListingType,
  Message,
  Notification,
  Paginated,
  Payment,
  PriceUnit,
  User,
} from "./api-types";

// ---- Catalog (public) ----
export async function listCategories(type?: ListingType) {
  const r = await apiFetchPublic<{ data: Category[] }>("/categories", {
    query: type ? { type } : undefined,
  });
  return r.data;
}
export async function getCategory(id: number) {
  const r = await apiFetchPublic<Envelope<Category>>(`/categories/${id}`);
  return r.data;
}

// ---- Listing discovery (public) ----
export interface ListingSearch {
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

// ---- Farms ----
export async function listFarms() {
  return apiFetch<Paginated<Farm>>("/farms");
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

// ---- Bookings & orders ----
export async function listBookings() {
  return apiFetch<Paginated<Booking>>("/bookings");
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
  body: { operator_id?: number | null; quoted_price?: number | null; scheduled_for?: string | null } = {},
) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/accept`, { method: "PATCH", body });
}
export async function declineBooking(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/decline`, { method: "PATCH" });
}
export async function startBooking(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/start`, { method: "PATCH" });
}
export async function completeBooking(
  id: number,
  body: { final_price: number; actual_hectares?: number | null; actual_hours?: number | null; quantity?: number | null; completion_notes?: string | null },
) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/complete`, { method: "PATCH", body });
}

// ---- Provider listings ----
export async function listProviderListings() {
  return apiFetch<Paginated<Listing> | { data: Listing[] }>("/provider/listings");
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
  current_lat?: number | null;
  current_lng?: number | null;
  service_radius_km?: number | null;
  quantity_available?: number | null;
  unit?: string | null;
  operator_id?: number | null;
  photo_url?: string | null;
  attributes?: Record<string, unknown> | null;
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
export async function refundPayment(id: number) {
  return apiFetch<Envelope<Payment>>(`/payments/${id}/refund`, { method: "POST", body: {} });
}

// ---- Notifications ----
export async function listNotifications() {
  return apiFetch<{ data: Notification[]; unread_count: number }>("/notifications");
}
export async function markNotificationRead(id: string) {
  return apiFetch<void>(`/notifications/${id}/read`, { method: "PATCH" });
}
export async function markAllNotificationsRead() {
  return apiFetch<void>("/notifications/read-all", { method: "PATCH" });
}

// ---- Messaging (conversations + messages) ----
export async function listConversations() {
  return apiFetch<Paginated<Conversation>>("/conversations");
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

// ---- Admin ----
export async function adminListUsers() {
  return apiFetch<Paginated<User> | { data: User[] }>("/admin/users");
}
export async function adminSuspendUser(id: number) {
  return apiFetch<void>(`/admin/users/${id}/suspend`, { method: "PATCH" });
}
export async function adminReactivateUser(id: number) {
  return apiFetch<void>(`/admin/users/${id}/reactivate`, { method: "PATCH" });
}
export async function adminListBookings() {
  return apiFetch<Paginated<Booking> | { data: Booking[] }>("/admin/bookings");
}
export async function adminListPayments() {
  return apiFetch<Paginated<Payment> | { data: Payment[] }>("/admin/payments");
}
export async function adminStats() {
  const r = await apiFetch<Envelope<AdminStats> | AdminStats>("/admin/stats");
  // Normalize whether backend returns {data:{...}} or {...}
  return "data" in (r as object) ? (r as Envelope<AdminStats>).data : (r as AdminStats);
}

// Utility: pull a flat array from either Paginated or {data}
export function pickArray<T>(r: Paginated<T> | { data: T[] }): T[] {
  return r.data ?? [];
}
