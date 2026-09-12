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
} from "@/lib/services";
import { parseBody } from "@/lib/listing-form";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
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
    if (body.sale_mode === "auction" && !body.auction?.starting_price) {
      return { ok: false, message: "A starting price is required for an auction." };
    }
    if (body.sale_mode === "auction" && !body.lot_grade) {
      return { ok: false, message: "Say whether the lot is reparable, for parts, or scrap." };
    }
    await createProviderListing(body);
    revalidatePath("/farmer/listings");
    revalidatePath("/farmer");
    revalidatePath("/farmer/auctions");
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
