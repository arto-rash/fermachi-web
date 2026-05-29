"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { acceptBooking, declineBooking, startBooking, completeBooking } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

function bust() {
  revalidatePath("/owner/bookings");
  revalidatePath("/owner");
}

export async function acceptAction(
  id: number,
  body: { tractor_id: number; operator_id?: number | null; quoted_price?: number | null; scheduled_for?: string | null },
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
  body: { final_price: number; actual_hectares?: number | null; actual_hours?: number | null; completion_notes?: string | null },
): Promise<Result> {
  try {
    await completeBooking(id, body);
    bust();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
