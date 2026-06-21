"use server";

import { revalidatePath } from "next/cache";
import { adminApproveListing, adminRejectListing } from "@/lib/services";
import { requireRole } from "@/lib/session";

export async function approveListingAction(id: number, note?: string, photos?: string[]) {
  await requireRole("admin");
  await adminApproveListing(id, { note: note || undefined, photos });
  revalidatePath("/admin/listings");
  revalidatePath(`/admin/listings/${id}`);
}

export async function rejectListingAction(id: number, reason: string) {
  await requireRole("admin");
  await adminRejectListing(id, reason || undefined);
  revalidatePath("/admin/listings");
  revalidatePath(`/admin/listings/${id}`);
}
