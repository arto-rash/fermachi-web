"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "./LocaleProvider";
import { LOCALES, LOCALE_LABEL } from "@/lib/i18n";
import { setLocaleAction } from "@/app/locale/actions";

export function LocaleToggle() {
  const { locale } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="locale-toggle flex items-center gap-0.5 p-0.5 border rounded-lg bg-[var(--card)] text-xs">
      {LOCALES.map((l) => (
        <button
          key={l}
          onClick={() =>
            start(async () => {
              await setLocaleAction(l);
              router.refresh();
            })
          }
          disabled={pending}
          className={`px-2 py-1 rounded-md font-semibold transition-colors ${
            l === locale
              ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
              : "text-[var(--muted)] hover:bg-[var(--border-soft)]"
          }`}
        >
          {LOCALE_LABEL[l]}
        </button>
      ))}
    </div>
  );
}
