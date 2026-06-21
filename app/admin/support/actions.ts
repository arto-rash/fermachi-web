"use server";

import { revalidatePath } from "next/cache";
import { adminReplySupport, adminResolveSupport } from "@/lib/services";
import { requireRole } from "@/lib/session";

export async function replySupportAction(threadId: number, body: string) {
  await requireRole("admin");
  await adminReplySupport(threadId, body);
  revalidatePath(`/admin/support/${threadId}`);
  revalidatePath("/admin/support");
}

export async function resolveSupportAction(threadId: number) {
  await requireRole("admin");
  await adminResolveSupport(threadId);
  revalidatePath(`/admin/support/${threadId}`);
  revalidatePath("/admin/support");
}
