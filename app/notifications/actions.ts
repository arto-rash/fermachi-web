"use server";

import { revalidatePath } from "next/cache";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/services";

export async function markAllReadAction() {
  try {
    await markAllNotificationsRead();
  } catch {
    // best effort
  }
  for (const p of ["/notifications", "/", "/admin"]) {
    revalidatePath(p);
  }
}

export async function markReadAction(id: string) {
  try {
    await markNotificationRead(id);
  } catch {
    // best effort
  }
}
