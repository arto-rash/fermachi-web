"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import {
  createAiConversation,
  deleteAiConversation,
  getAiConversation,
  subscribeAi,
  uploadImage,
} from "@/lib/services";
import type { AiMessage } from "@/lib/api-types";

/** Stub-activate the FermachiAI subscription (#32). */
export async function subscribeAiAction(): Promise<{ ok: boolean; message?: string }> {
  try {
    await subscribeAi();
    return { ok: true };
  } catch (e) {
    return { ok: false, message: errorMessage(e) };
  }
}

type CreateResult =
  | { ok: true; id: number }
  | { ok: false; message: string };

/** Start a fresh chat. Returns the new conversation id so the client can navigate. */
export async function createConversationAction(): Promise<CreateResult> {
  try {
    const c = await createAiConversation();
    // No revalidatePath here. The client moves the URL to /ai/{id} with
    // history.replaceState right after this resolves; Next treats that as a
    // restore, discards a still-pending revalidating action and refreshes the
    // new URL, which remounted the chat mid-reply (the user was "thrown out"
    // and the empty render stayed cached). The list catches up on the reply's
    // `done` instead (AiChat's realtime effect refreshes then).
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

/**
 * Reload a thread's messages from the server. Used as the WebSocket-down fallback
 * in AiChat: the reply is generated on the backend queue and persisted regardless
 * of realtime, so if no `ai.reply.done` arrives we pull the saved thread.
 */
export async function loadThreadAction(id: number): Promise<AiMessage[]> {
  try {
    const c = await getAiConversation(id);
    return c.messages ?? [];
  } catch {
    return [];
  }
}

type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/** Upload an image the farmer wants to ask FermachiAI about. Returns its hosted URL. */
export async function uploadAiImageAction(formData: FormData): Promise<UploadResult> {
  try {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: "No file selected." };
    }
    const { url } = await uploadImage(file);
    return { ok: true, url };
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
