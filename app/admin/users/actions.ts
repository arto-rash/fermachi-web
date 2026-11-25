"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import { adminMarkTestUser, adminReactivateUser, adminRestoreUser, adminSuspendUser, adminUpdateUser, type AdminUserBody } from "@/lib/services";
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
export async function markTestUserAction(id: number, isTest: boolean): Promise<Result> {
  try {
    await requireRole("admin");
    await adminMarkTestUser(id, isTest);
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

/** Correct an account, its types and its owner / operator details. */
export async function updateUserAction(id: number, body: AdminUserBody): Promise<Result> {
  await requireRole("admin");
  try {
    await adminUpdateUser(id, body);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
