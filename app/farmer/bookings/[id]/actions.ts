"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { agreeBookingPrice, cancelBooking, confirmBookingDone, createPayment, proposeBookingPrice, reviewBooking } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

function toResult(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

export async function cancelBookingAction(id: number): Promise<Result> {
  try {
    await cancelBooking(id);
    revalidatePath(`/farmer/bookings/${id}`);
    revalidatePath("/farmer/bookings");
    return { ok: true };
  } catch (e) {
    return toResult(e);
  }
}

export async function proposePriceAction(id: number, price: number): Promise<Result> {
  try {
    await proposeBookingPrice(id, { price });
    revalidatePath(`/farmer/bookings/${id}`);
    revalidatePath("/farmer/bookings");
    return { ok: true };
  } catch (e) {
    return toResult(e);
  }
}

export async function agreePriceAction(id: number): Promise<Result> {
  try {
    await agreeBookingPrice(id);
    revalidatePath(`/farmer/bookings/${id}`);
    revalidatePath("/farmer/bookings");
    return { ok: true };
  } catch (e) {
    return toResult(e);
  }
}

export async function reviewBookingAction(
  id: number,
  body: { rating: number; comment?: string },
): Promise<Result> {
  try {
    await reviewBooking(id, body);
    revalidatePath(`/farmer/bookings/${id}`);
    revalidatePath("/farmer/bookings");
    return { ok: true };
  } catch (e) {
    return toResult(e);
  }
}

export async function payBookingAction(
  id: number,
  body: { amount: number; method: "cash" | "mobile_money" | "card" | "bank_transfer"; currency?: string },
): Promise<Result> {
  try {
    await createPayment(id, body);
    revalidatePath(`/farmer/bookings/${id}`);
    return { ok: true };
  } catch (e) {
    return toResult(e);
  }
}

export async function confirmDoneAction(id: number): Promise<Result> {
  try {
    await confirmBookingDone(id);
    revalidatePath(`/farmer/bookings/${id}`);
    revalidatePath("/farmer/bookings");
    return { ok: true };
  } catch (e) {
    return toResult(e);
  }
}
