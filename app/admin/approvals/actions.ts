"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import {
  adminDecideEquipment,
  adminDecideTractor,
  adminDocumentUrl,
  adminTexpasportUrl,
  adminUpdateTractorService,
  adminUpdateTractorSettings,
} from "@/lib/services";

/** A short-lived link to an applicant's ID card or licence. */
export async function documentUrlAction(userId: number, kind: "id" | "licence"): Promise<ActionResult & { url?: string }> {
  try {
    const r = await adminDocumentUrl(userId, kind);
    return { ok: true, url: r.url };
  } catch (e) {
    return actionError(e);
  }
}

/** A short-lived link to a tractor's texpasport, front or back. */
export async function texpasportUrlAction(equipmentId: number, side: "front" | "back" = "front"): Promise<ActionResult & { url?: string }> {
  try {
    const r = await adminTexpasportUrl(equipmentId, side);
    return { ok: true, url: r.url };
  } catch (e) {
    return actionError(e);
  }
}

/** Approve or reject one tractor (a reason on a rejection). */
export async function decideEquipmentAction(
  equipmentId: number,
  decision: "approve" | "reject",
  reason?: string,
): Promise<ActionResult> {
  try {
    await adminDecideEquipment(equipmentId, decision, reason);
    revalidatePath("/admin/approvals");
    revalidatePath("/admin/users", "layout");
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

/** Approve or reject an owner (company or person) or an operator (licence). */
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
  body: {
    reference_price_per_ha?: number;
    fuel_l_per_ha?: number;
    operator_rate_per_ha?: number | null;
    is_active?: boolean;
    /** A photo from the upload action; null goes back to the apps' own. */
    image_url?: string | null;
    /** Months 1–12 the work is in season (the home row). */
    season_months?: number[];
    /** Move the work's open jobs to the new price too. */
    apply_to_open_jobs?: boolean;
  },
): Promise<ActionResult & { openJobsUpdated?: number }> {
  try {
    const r = await adminUpdateTractorService(id, body);
    revalidatePath("/admin/tractor-prices");
    return { ok: true, openJobsUpdated: r.open_jobs_updated ?? 0 };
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
