"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import type { ContactSettingsInput } from "@/lib/api-types";
import { adminUpdateContact } from "@/lib/services";

type Result = ActionResult;


export async function saveContactAction(body: ContactSettingsInput): Promise<Result> {
  try {
    await adminUpdateContact(body);
    revalidatePath("/admin/settings");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
