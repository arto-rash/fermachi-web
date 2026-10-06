import { ApiError } from "@/lib/api";

/** What a form's server action hands back to the client. */
export type ActionResult = { ok: true } | { ok: false; message: string };

/**
 * An API failure as a message a person can read: the validation errors if
 * there are any, else the API's message, else the error's own.
 */
export function actionError(e: unknown): { ok: false; message: string } {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}
