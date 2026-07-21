"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { agreeBookingPrice, cancelBooking, confirmBookingDone, confirmPayment, createPayment, proposeBookingPrice, reviewBooking } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };
/** Pay can also hand back a hosted-checkout URL to redirect to (United Payment). */
type PayResult = { ok: true; checkoutUrl?: string | null; paymentId?: number } | { ok: false; message: string };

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
): Promise<PayResult> {
  try {
    const { data: payment } = await createPayment(id, body);
    revalidatePath(`/farmer/bookings/${id}`);
    // Redirect rails (United Payment) come back `processing` with a hosted URL;
    // instant rails (stub/cash) come back already funded and have no URL.
    return { ok: true, checkoutUrl: payment.checkout_url ?? null, paymentId: payment.id };
  } catch (e) {
    return toResult(e);
  }
}

/** Settle a redirect payment after the buyer returns from the hosted page. */
export async function confirmPaymentAction(
  id: number,
): Promise<{ ok: true; status: string; bookingId: number } | { ok: false; message: string }> {
  try {
    const p = await confirmPayment(id);
    return { ok: true, status: p.status, bookingId: p.booking_id };
  } catch (e) {
    const r = toResult(e);
    return r.ok ? { ok: false, message: "" } : r;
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
