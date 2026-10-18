"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "./LocaleProvider";
import { Icon } from "./ui";
import { LOCALES, LOCALE_LABEL, LOCALE_NAME } from "@/lib/i18n";
import { setLocaleAction } from "@/app/locale/actions";

/** One small pill with the current language; the others in a short menu. */
export function LocaleToggle() {
  const { locale } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={LOCALE_NAME[locale]}
        disabled={pending}
        onClick={() => setOpen((o) => !o)}
        className="locale-toggle inline-flex h-9 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] pl-3 pr-2 text-xs font-bold"
      >
        {LOCALE_LABEL[locale]}
        <Icon name="chevronDown" size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul role="menu" className="absolute right-0 top-full z-50 mt-1.5 w-44 rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-1.5 text-[var(--foreground)]">
          {LOCALES.map((l) => (
            <li key={l} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={l === locale}
                onClick={() => {
                  setOpen(false);
                  if (l === locale) return;
                  start(async () => {
                    await setLocaleAction(l);
                    router.refresh();
                  });
                }}
                className={`locale-item flex w-full items-center justify-between rounded-[12px] px-3 py-2.5 text-left text-sm ${
                  l === locale ? "bg-[var(--primary-soft)] font-bold text-[var(--primary)]" : "hover:bg-[var(--border-soft)]"
                }`}
              >
                {LOCALE_NAME[l]}
                {l === locale && <Icon name="check" size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
