"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { claimBooking } from "@/lib/services";

export type ClaimResult =
  | { ok: true; bookingId: number }
  | { ok: false; message: string };

export async function claimRequestAction(id: number): Promise<ClaimResult> {
  try {
    const res = await claimBooking(id);
    revalidatePath("/farmer/requests");
    revalidatePath("/farmer/bookings");
    revalidatePath("/farmer/bookings");
    return { ok: true, bookingId: res.data.id };
  } catch (e) {
    if (e instanceof ApiError) {
      const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
      const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
      return { ok: false, message: detail || b?.message || e.message };
    }
    return { ok: false, message: (e as Error).message };
  }
}
