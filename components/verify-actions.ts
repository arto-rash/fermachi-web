"use server";

import { apiFetch } from "@/lib/api";

/** Re-send the confirmation email to the signed-in, still-unverified member. */
export async function resendVerificationAction(): Promise<{ ok: boolean }> {
  try {
    await apiFetch("/auth/email/resend", { method: "POST" });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
