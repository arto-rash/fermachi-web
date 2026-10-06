"use server";

import { revalidatePath } from "next/cache";
import { adminReplySupport, adminResolveSupport, uploadImage } from "@/lib/services";
import { requireRole } from "@/lib/session";

type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/** Upload an image to attach to an admin support reply (#30). */
export async function uploadSupportImageAction(formData: FormData): Promise<UploadResult> {
  await requireRole("admin");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "" };
  try {
    const { url } = await uploadImage(file);
    return { ok: true, url };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Upload failed" };
  }
}

export async function replySupportAction(threadId: number, body: string, attachmentUrl?: string | null) {
  await requireRole("admin");
  await adminReplySupport(threadId, body, attachmentUrl ?? null);
  // The whole panel: the nav badge counts threads awaiting a reply.
  revalidatePath("/admin", "layout");
}

export async function resolveSupportAction(threadId: number) {
  await requireRole("admin");
  await adminResolveSupport(threadId);
  // The whole panel: the nav badge counts threads awaiting a reply.
  revalidatePath("/admin", "layout");
}
