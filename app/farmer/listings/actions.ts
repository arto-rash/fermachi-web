"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import {
  createProviderListing,
  deleteProviderListing,
  makeListingPremium,
  updateProviderListing,
  uploadImage,
  uploadVideo,
  type ProviderListingBody,
} from "@/lib/services";
import type { ListingStatus, ListingType, PriceUnit } from "@/lib/api-types";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

function parseBody(formData: FormData): ProviderListingBody {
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

  return {
    category_id: num("category_id") ?? 0,
    type,
    title: get("title"),
    description: get("description") || null,
    status,
    price: num("price"),
    price_unit,
    currency: "AZN",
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

export type UploadResult =
  | { ok: true; url: string }
  | { ok: false; message: string };

/** Upload an image file (forwarded from the client) and return its stored URL. */
export async function uploadImageAction(formData: FormData): Promise<UploadResult> {
  try {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: "No file selected." };
    }
    const res = await uploadImage(file);
    return { ok: true, url: res.url };
  } catch (e) {
    const r = err(e);
    return { ok: false, message: r.ok ? "Upload failed." : r.message };
  }
}

/** Upload a product video file (forwarded from the client) and return its URL. */
export async function uploadVideoAction(formData: FormData): Promise<UploadResult> {
  try {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: "No file selected." };
    }
    const res = await uploadVideo(file);
    return { ok: true, url: res.url };
  } catch (e) {
    const r = err(e);
    return { ok: false, message: r.ok ? "Upload failed." : r.message };
  }
}

export async function addTractorAction(formData: FormData): Promise<Result> {
  try {
    const body = parseBody(formData);
    if (!body.category_id) return { ok: false, message: "Category is required." };
    if (!body.title) return { ok: false, message: "Title is required." };
    await createProviderListing(body);
    revalidatePath("/farmer/listings");
    revalidatePath("/farmer");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function editTractorAction(id: number, formData: FormData): Promise<Result> {
  try {
    const body = parseBody(formData);
    if (!body.category_id) return { ok: false, message: "Category is required." };
    if (!body.title) return { ok: false, message: "Title is required." };
    await updateProviderListing(id, body);
    revalidatePath(`/farmer/listings/${id}`);
    revalidatePath("/farmer/listings");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function deleteTractorAction(id: number): Promise<Result> {
  try {
    await deleteProviderListing(id);
    revalidatePath("/farmer/listings");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

/** Pay the monthly fee to promote a listing to the top of discovery. */
export async function makePremiumAction(id: number): Promise<Result> {
  try {
    await makeListingPremium(id);
    revalidatePath(`/farmer/listings/${id}`);
    revalidatePath("/farmer/listings");
    revalidatePath("/marketplace");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
