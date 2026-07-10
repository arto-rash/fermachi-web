"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { sendMessage, uploadImage } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };
type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/** Upload an image to attach to a message. Returns its hosted URL (#30). */
export async function uploadMessageImageAction(formData: FormData): Promise<UploadResult> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "" };
  try {
    const { url } = await uploadImage(file);
    return { ok: true, url };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Upload failed" };
  }
}

export async function sendMessageAction(
  conversationId: number,
  body: string,
  attachmentUrl?: string | null,
): Promise<Result> {
  const text = body.trim();
  if (!text && !attachmentUrl) return { ok: false, message: "" };
  try {
    await sendMessage(conversationId, text, attachmentUrl ?? null);
    revalidatePath(`/messages/${conversationId}`);
    revalidatePath("/messages");
    return { ok: true };
  } catch (e) {
    if (e instanceof ApiError) {
      const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
      const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
      return { ok: false, message: detail || b?.message || e.message };
    }
    return { ok: false, message: (e as Error).message };
  }
}
