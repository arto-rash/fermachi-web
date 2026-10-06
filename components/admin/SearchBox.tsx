"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui";

/**
 * Search for an admin list. Typing updates `?q=` after a short pause (and
 * goes back to page 1); every other filter in the URL is kept, so search,
 * pills and paging combine and the URL stays shareable.
 */
export function SearchBox({ placeholder, clearLabel }: { placeholder: string; clearLabel: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("q") ?? "";
  const [value, setValue] = useState(current);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A pill or back-navigation changed the URL: show what it now says.
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    setValue(current);
  }

  const push = (q: string) => {
    const sp = new URLSearchParams(params.toString());
    if (q.trim()) sp.set("q", q.trim());
    else sp.delete("q");
    sp.delete("page");
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <label className="relative flex min-w-0 flex-1 items-center sm:max-w-sm">
      <span className="pointer-events-none absolute left-3 text-[var(--muted)]">
        <Icon name="search" size={18} />
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => {
          const v = e.target.value;
          setValue(v);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => push(v), 300);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            if (timer.current) clearTimeout(timer.current);
            push(value);
          }
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--card)] pl-10 pr-10 text-sm outline-none focus:border-[var(--primary)]"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            push("");
          }}
          aria-label={clearLabel}
          title={clearLabel}
          className="absolute right-1 grid h-9 w-9 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--border-soft)]"
        >
          <Icon name="close" size={18} />
        </button>
      )}
    </label>
  );
}
