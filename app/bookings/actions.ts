"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import {
  acceptBooking,
  agreeBookingPrice,
  completeBooking,
  declineBooking,
  listBookings,
  proposeBookingPrice,
  startBooking,
  withdrawBooking,
} from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

/** The next page of the orders list (infinite scroll). */
export async function loadBookingsAction(page: number) {
  const res = await listBookings({ page, per_page: 20 });
  return { items: res.data ?? [], meta: res.meta };
}

function bust() {
  revalidatePath("/bookings");
  revalidatePath("/");
}

export async function acceptAction(
  id: number,
  body: { quoted_price?: number | null; scheduled_for?: string | null } = {},
): Promise<Result> {
  try {
    await acceptBooking(id, body);
    bust();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function declineAction(id: number): Promise<Result> {
  try {
    await declineBooking(id);
    bust();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function startAction(id: number): Promise<Result> {
  try {
    await startBooking(id);
    bust();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function completeAction(
  id: number,
  body: { actual_hectares?: number | null; actual_hours?: number | null; quantity?: number | null; completion_notes?: string | null } = {},
): Promise<Result> {
  try {
    await completeBooking(id, body);
    bust();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function proposePriceAction(id: number, price: number): Promise<Result> {
  try {
    await proposeBookingPrice(id, { price });
    bust();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function agreePriceAction(id: number): Promise<Result> {
  try {
    await agreeBookingPrice(id);
    bust();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function withdrawAction(id: number, reason?: string): Promise<Result> {
  try {
    await withdrawBooking(id, reason);
    bust();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
