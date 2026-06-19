"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE } from "@/lib/locale";
import { LOCALES, type Locale } from "@/lib/i18n";
import { updateProfile } from "@/lib/services";

export async function setLocaleAction(locale: Locale) {
  if (!(LOCALES as string[]).includes(locale)) return;
  const c = await cookies();
  c.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  // Sync to the account too (best-effort) so server-sent notifications/push
  // arrive in this language. Silently ignored when signed out.
  try {
    await updateProfile({ locale });
  } catch {
    // not signed in, or API unavailable – the cookie still drives the UI.
  }

  revalidatePath("/", "layout");
}
