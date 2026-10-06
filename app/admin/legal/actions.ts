"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import type { LegalDocInput, LegalSlug } from "@/lib/api-types";
import { adminUpdateLegal } from "@/lib/services";

type Result = ActionResult;


export async function saveLegalAction(
  slug: LegalSlug,
  documents: Record<string, LegalDocInput>,
): Promise<Result> {
  try {
    await adminUpdateLegal(slug, documents);
    revalidatePath("/admin/legal");
    revalidatePath("/terms");
    revalidatePath("/privacy");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
