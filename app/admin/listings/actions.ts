"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { adminApproveListing, adminRejectListing } from "@/lib/services";
import { requireRole } from "@/lib/session";

type Result = { ok: true } | { ok: false; message: string };

function toResult(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

export async function approveListingAction(
  id: number,
  note?: string,
  photos?: string[],
  photosReason?: string,
): Promise<Result> {
  try {
    await requireRole("admin");
    await adminApproveListing(id, { note: note || undefined, photos, photos_reason: photosReason || undefined });
    revalidatePath("/admin/listings");
    revalidatePath(`/admin/listings/${id}`);
    return { ok: true };
  } catch (e) {
    return toResult(e);
  }
}

export async function rejectListingAction(id: number, reason: string): Promise<Result> {
  try {
    await requireRole("admin");
    await adminRejectListing(id, reason);
    revalidatePath("/admin/listings");
    revalidatePath(`/admin/listings/${id}`);
    return { ok: true };
  } catch (e) {
    return toResult(e);
  }
}
