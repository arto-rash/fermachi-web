"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { createBooking, type CreateBookingBody } from "@/lib/services";

export type BookResult =
  | { ok: true; bookingId: number }
  | { ok: false; message: string };

export async function submitBooking(body: CreateBookingBody): Promise<BookResult> {
  try {
    const res = await createBooking(body);
    revalidatePath("/farmer");
    revalidatePath("/farmer/bookings");
    return { ok: true, bookingId: res.data.id };
  } catch (e) {
    if (e instanceof ApiError) {
      const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
      const detail =
        b?.errors && Object.values(b.errors).flat().join(" · ");
      return { ok: false, message: detail || b?.message || e.message };
    }
    return { ok: false, message: (e as Error).message };
  }
}
