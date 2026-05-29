import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALES, getDict, type Dict, type Locale } from "./i18n";

export const LOCALE_COOKIE = "hf_locale";

export async function getLocale(): Promise<Locale> {
  const c = await cookies();
  const raw = c.get(LOCALE_COOKIE)?.value;
  if (raw && (LOCALES as string[]).includes(raw)) return raw as Locale;
  return DEFAULT_LOCALE;
}

export async function getT(): Promise<Dict> {
  return getDict(await getLocale());
}
