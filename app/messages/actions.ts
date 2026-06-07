"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { sendMessage } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

export async function sendMessageAction(
  conversationId: number,
  body: string,
): Promise<Result> {
  const text = body.trim();
  if (!text) return { ok: false, message: "" };
  try {
    await sendMessage(conversationId, text);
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
