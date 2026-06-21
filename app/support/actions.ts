"use server";

import { revalidatePath } from "next/cache";
import { sendSupportMessage } from "@/lib/services";
import { requireUser } from "@/lib/session";

export async function sendSupportMessageAction(body: string) {
  await requireUser();
  await sendSupportMessage(body);
  revalidatePath("/support");
}
