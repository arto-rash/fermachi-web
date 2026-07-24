"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { adminReactivateUser, adminRestoreUser, adminSuspendUser } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

export async function suspendUserAction(id: number): Promise<Result> {
  try {
    await adminSuspendUser(id);
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
export async function reactivateUserAction(id: number): Promise<Result> {
  try {
    await adminReactivateUser(id);
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
export async function restoreUserAction(id: number): Promise<Result> {
  try {
    await adminRestoreUser(id);
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
