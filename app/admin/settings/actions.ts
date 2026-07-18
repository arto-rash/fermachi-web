"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import type { ContactSettingsInput } from "@/lib/api-types";
import { adminUpdateContact } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

export async function saveContactAction(body: ContactSettingsInput): Promise<Result> {
  try {
    await adminUpdateContact(body);
    revalidatePath("/admin/settings");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
