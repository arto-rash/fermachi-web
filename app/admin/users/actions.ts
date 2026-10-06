"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import { adminReactivateUser, adminRestoreUser, adminSuspendUser } from "@/lib/services";
import { requireRole } from "@/lib/session";

type Result = ActionResult;

export async function suspendUserAction(id: number): Promise<Result> {
  try {
    await requireRole("admin");
    await adminSuspendUser(id);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
export async function reactivateUserAction(id: number): Promise<Result> {
  try {
    await requireRole("admin");
    await adminReactivateUser(id);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
export async function restoreUserAction(id: number): Promise<Result> {
  try {
    await requireRole("admin");
    await adminRestoreUser(id);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
