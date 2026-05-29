// Wire types matching the Fermachi backend.
// Source: http://localhost:8000/docs.openapi + live probes.

export type Role = "farmer" | "owner" | "operator" | "admin";

export type BookingStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "in_progress"
  | "completed"
  | "cancelled";

export type TractorStatus = "available" | "busy" | "maintenance" | "inactive";

export type BillingUnit = "per_hour" | "per_hectare" | "per_trip";

export type PaymentMethod = "cash" | "mobile_money" | "card" | "bank_transfer";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  roles: Role[];
  country: string | null;
  region: string | null;
  home_lat: string | number | null;
  home_lng: string | number | null;
  rating_avg: number;
  rating_count: number | null;
  is_active: boolean | null;
  created_at: string;
}

export interface Service {
  id: number;
  name: string;
  slug: string;
  description: string;
  billing_unit: BillingUnit;
  suggested_rate: number;
  icon: string | null;
  is_active: boolean;
}

export interface Implement {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string;
  icon: string | null;
}

export interface Farm {
  id: number;
  name: string;
  address: string | null;
  region: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
  size_hectares: number;
  primary_crop: string | null;
  soil_type: string | null;
  notes: string | null;
  created_at: string;
}

export interface Tractor {
  id: number;
  name: string;
  make: string;
  model: string;
  year: number | null;
  horsepower: number | null;
  registration_number: string | null;
  status: TractorStatus;
  rates: {
    hourly: number | null;
    daily: number | null;
    per_hectare: number | null;
  };
  location: {
    lat: number | null;
    lng: number | null;
    service_radius_km: number | null;
  };
  distance_km: number | null;
  rating_avg: number;
  rating_count: number;
  photo_url: string | null;
  description: string | null;
  owner: User;
  operator: User | null;
  implements: Implement[];
  services: Service[];
}

export interface Booking {
  id: number;
  reference: string;
  status: BookingStatus;
  currency: string | null;
  estimated_hectares: number | null;
  actual_hectares: number | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  quoted_price: number | null;
  final_price: number | null;
  notes: string | null;
  completion_notes: string | null;
  cancellation_reason: string | null;
  requested_at: string;
  scheduled_for: string;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  farmer: User;
  owner: User | null;
  operator: User | null;
  farm: Farm | null;
  service: Service | null;
  tractor: Tractor | null;
}

export interface Payment {
  id: number;
  booking_id: number;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: string;
  provider_reference: string | null;
  paid_at: string | null;
  refunded_at: string | null;
  created_at: string;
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

export interface AuthResponse {
  token: string;
  user: User;
}

export interface AdminStats {
  total_users?: number;
  total_farmers?: number;
  total_owners?: number;
  total_operators?: number;
  total_tractors?: number;
  total_bookings?: number;
  active_bookings?: number;
  completed_bookings?: number;
  total_revenue?: number;
  bookings_by_status?: Record<string, number>;
  // Backend shape unknown — accept anything else.
  [key: string]: unknown;
}
