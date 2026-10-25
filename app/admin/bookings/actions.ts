"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import { adminChangeBookingStatus, adminPaymentReceived } from "@/lib/services";
import { requireRole } from "@/lib/session";

export type AdminJobStatus = "open" | "ready" | "in_progress" | "completed" | "cancelled";

/** Move a tractor job to any stage with a note; both sides are told. */
export async function changeStatusAction(id: number, status: AdminJobStatus, note: string): Promise<ActionResult> {
  await requireRole("admin");
  try {
    await adminChangeBookingStatus(id, status, note);
    revalidatePath(`/admin/bookings/${id}`);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

/** A bank transfer reached our account: the job becomes ready. */
export async function paymentReceivedAction(paymentId: number): Promise<ActionResult> {
  await requireRole("admin");
  try {
    await adminPaymentReceived(paymentId);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
