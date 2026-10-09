"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import { adminDecideTractor, adminUpdateTractorService, adminUpdateTractorSettings } from "@/lib/services";

/** Approve or reject an owner (company + VÖEN) or an operator (licence). */
export async function decideTractorAction(
  userId: number,
  side: "owner" | "operator",
  decision: "approve" | "reject",
  reason?: string,
): Promise<ActionResult> {
  try {
    await adminDecideTractor(userId, side, decision, reason);
    revalidatePath("/admin/approvals");
    revalidatePath(`/admin/users/${userId}`);
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

export async function saveTractorServiceAction(
  id: number,
  body: { reference_price_per_ha?: number; fuel_l_per_ha?: number; operator_rate_per_ha?: number | null; is_active?: boolean },
): Promise<ActionResult> {
  try {
    await adminUpdateTractorService(id, body);
    revalidatePath("/admin/tractor-prices");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

export async function saveFuelPriceAction(price: number): Promise<ActionResult> {
  try {
    await adminUpdateTractorSettings(price);
    revalidatePath("/admin/tractor-prices");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
