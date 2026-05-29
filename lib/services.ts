import "server-only";
import { apiFetch, apiFetchPublic } from "./api";
import type {
  AdminStats,
  Booking,
  Envelope,
  Farm,
  Implement,
  Notification,
  Paginated,
  Payment,
  Service,
  Tractor,
  User,
} from "./api-types";

// ---- Catalog (public) ----
export async function listServices() {
  const r = await apiFetchPublic<{ data: Service[] }>("/services");
  return r.data;
}
export async function listImplements() {
  const r = await apiFetchPublic<{ data: Implement[] }>("/implements");
  return r.data;
}

// ---- Tractor discovery (public) ----
export interface TractorSearch {
  lat?: number;
  lng?: number;
  radius_km?: number;
  service_id?: number;
  implement_id?: number;
  min_hp?: number;
  per_page?: number;
  [key: string]: number | undefined;
}
export async function searchTractors(params: TractorSearch = {}) {
  return apiFetchPublic<Paginated<Tractor>>("/tractors", { query: params });
}
export async function getTractor(id: number) {
  const r = await apiFetchPublic<Envelope<Tractor>>(`/tractors/${id}`);
  return r.data;
}

// ---- Farms (farmer) ----
export async function listFarms() {
  return apiFetch<Paginated<Farm>>("/farms");
}
export async function getFarm(id: number) {
  const r = await apiFetch<Envelope<Farm>>(`/farms/${id}`);
  return r.data;
}
export async function createFarm(body: Partial<Farm> & { latitude: number; longitude: number; size_hectares: number; name: string }) {
  return apiFetch<Envelope<Farm>>("/farms", { method: "POST", body });
}
export async function updateFarm(id: number, body: Partial<Farm>) {
  return apiFetch<Envelope<Farm>>(`/farms/${id}`, { method: "PUT", body });
}
export async function deleteFarm(id: number) {
  return apiFetch<void>(`/farms/${id}`, { method: "DELETE" });
}

// ---- Bookings ----
export async function listBookings() {
  return apiFetch<Paginated<Booking>>("/bookings");
}
export async function getBooking(id: number) {
  const r = await apiFetch<Envelope<Booking>>(`/bookings/${id}`);
  return r.data;
}
export interface CreateBookingBody {
  farm_id: number;
  service_id: number;
  scheduled_for: string;
  tractor_id?: number | null;
  implement_id?: number | null;
  estimated_hectares?: number | null;
  estimated_hours?: number | null;
  notes?: string | null;
}
export async function createBooking(body: CreateBookingBody) {
  return apiFetch<Envelope<Booking>>("/bookings", { method: "POST", body });
}
export async function cancelBooking(id: number) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/cancel`, { method: "PATCH" });
}
export async function acceptBooking(
  id: number,
  body: { tractor_id: number; operator_id?: number | null; quoted_price?: number | null; scheduled_for?: string | null },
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
  body: { final_price: number; actual_hectares?: number | null; actual_hours?: number | null; completion_notes?: string | null },
) {
  return apiFetch<Envelope<Booking>>(`/bookings/${id}/complete`, { method: "PATCH", body });
}

// ---- Owner tractors ----
export async function listOwnerTractors() {
  return apiFetch<Paginated<Tractor> | { data: Tractor[] }>("/owner/tractors");
}
export async function getOwnerTractor(id: number) {
  const r = await apiFetch<Envelope<Tractor>>(`/owner/tractors/${id}`);
  return r.data;
}
export interface OwnerTractorBody {
  make: string;
  model: string;
  name?: string | null;
  year?: number | null;
  horsepower?: number | null;
  registration_number?: string | null;
  status?: "available" | "busy" | "maintenance" | "inactive" | null;
  hourly_rate?: number | null;
  daily_rate?: number | null;
  per_hectare_rate?: number | null;
  current_lat?: number | null;
  current_lng?: number | null;
  service_radius_km?: number | null;
  operator_id?: number | null;
  description?: string | null;
  implements?: number[];
  services?: number[];
}
export async function createOwnerTractor(body: OwnerTractorBody) {
  return apiFetch<Envelope<Tractor>>("/owner/tractors", { method: "POST", body });
}
export async function updateOwnerTractor(id: number, body: OwnerTractorBody) {
  return apiFetch<Envelope<Tractor>>(`/owner/tractors/${id}`, { method: "PUT", body });
}
export async function deleteOwnerTractor(id: number) {
  return apiFetch<void>(`/owner/tractors/${id}`, { method: "DELETE" });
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
