"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/**
 * A table row that opens `href` when clicked anywhere on it. Older Safari
 * doesn't make a `position: relative` <tr> the containing block, so the
 * stretched-link overlay used on the phone cards spread over the whole table
 * there and every click opened the last row. The row's first cell still holds
 * a real link (keyboard, middle-click, copy link); this only adds the rest of
 * the row.
 */
export function ClickableRow({ href, className, children }: { href: string | null | undefined; className?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <tr
      className={`${className ?? ""} ${href ? "cursor-pointer" : ""}`}
      onClick={(e) => {
        if (!href) return;
        // Links, buttons and inputs in the row do their own thing.
        if ((e.target as HTMLElement).closest("a, button, input, select, textarea, label")) return;
        if (e.metaKey || e.ctrlKey) {
          window.open(href, "_blank", "noopener");
          return;
        }
        router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
