"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, getDict, type Dict, type Locale } from "@/lib/i18n";

const Ctx = createContext<{ locale: Locale; t: Dict }>({
  locale: DEFAULT_LOCALE,
  t: getDict(DEFAULT_LOCALE),
});

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return <Ctx.Provider value={{ locale, t: getDict(locale) }}>{children}</Ctx.Provider>;
}

export function useLocale() {
  return useContext(Ctx);
}

export function useT(): Dict {
  return useContext(Ctx).t;
}
