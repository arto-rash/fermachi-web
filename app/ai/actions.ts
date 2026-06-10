"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import {
  createAiConversation,
  deleteAiConversation,
  sendAiMessage,
} from "@/lib/services";
import type { AiMessage } from "@/lib/api-types";

type CreateResult =
  | { ok: true; id: number }
  | { ok: false; message: string };

/** Start a fresh chat. Returns the new conversation id so the client can navigate. */
export async function createConversationAction(): Promise<CreateResult> {
  try {
    const c = await createAiConversation();
    revalidatePath("/ai");
    return { ok: true, id: c.id };
  } catch (e) {
    return { ok: false, message: errorMessage(e) };
  }
}

type DeleteResult = { ok: true } | { ok: false; message: string };

export async function deleteConversationAction(id: number): Promise<DeleteResult> {
  try {
    await deleteAiConversation(id);
    revalidatePath("/ai");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: errorMessage(e) };
  }
}

type SendResult =
  | { ok: true; message: AiMessage }
  | { ok: false; message: string };

/**
 * Non-streaming fallback send (used if streaming fails). The primary send path
 * is the `/api/ai/[id]` route handler consumed client-side.
 */
export async function sendMessageAction(
  conversationId: number,
  content: string,
): Promise<SendResult> {
  const text = content.trim();
  if (!text) return { ok: false, message: "" };
  try {
    const res = await sendAiMessage(conversationId, text);
    revalidatePath(`/ai/${conversationId}`);
    revalidatePath("/ai");
    return { ok: true, message: res.message };
  } catch (e) {
    return { ok: false, message: errorMessage(e) };
  }
}

function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const b = e.body as
      | { message?: string; error?: string; errors?: Record<string, string[]> }
      | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return detail || b?.message || b?.error || e.message;
  }
  return (e as Error).message;
}
