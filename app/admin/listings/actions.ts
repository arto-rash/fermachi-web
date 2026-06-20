"use server";

import { revalidatePath } from "next/cache";
import { adminApproveListing, adminRejectListing } from "@/lib/services";
import { requireRole } from "@/lib/session";

export async function approveListingAction(id: number) {
  await requireRole("admin");
  await adminApproveListing(id);
  revalidatePath("/admin/listings");
}

export async function rejectListingAction(id: number, reason: string) {
  await requireRole("admin");
  await adminRejectListing(id, reason || undefined);
  revalidatePath("/admin/listings");
}
