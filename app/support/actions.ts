"use server";

import { revalidatePath } from "next/cache";
import { rateSupport, sendSupportMessage, uploadImage } from "@/lib/services";
import { requireUser } from "@/lib/session";

export async function sendSupportMessageAction(body: string, attachmentUrl?: string | null) {
  await requireUser();
  await sendSupportMessage(body, attachmentUrl ?? null);
  revalidatePath("/support");
}

/** Member rates their resolved support session (#29). */
export async function rateSupportAction(rating: number, feedback?: string | null) {
  await requireUser();
  await rateSupport(rating, feedback ?? null);
  revalidatePath("/support");
}

type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/** Upload an image to attach to a support message (#30). */
export async function uploadSupportImageAction(formData: FormData): Promise<UploadResult> {
  await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "" };
  try {
    const { url } = await uploadImage(file);
    return { ok: true, url };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Upload failed" };
  }
}
