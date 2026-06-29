"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useNavActive } from "./NavActive";

export function NavLink({
  href,
  icon,
  exact = false,
  match,
  children,
}: {
  href: string;
  icon?: ReactNode;
  exact?: boolean;
  /** Extra path prefixes that also light this item up (e.g. a sub-flow that
   *  lives under a different route, like booking under Discover). */
  match?: string[];
  children: ReactNode;
}) {
  const { target, setTarget, pathname } = useNavActive();
  // While a click's navigation is still in flight, highlight against the
  // optimistic target so the indicator moves instantly; otherwise use the
  // committed pathname.
  const ref = target ?? pathname;
  const active =
    (exact ? ref === href : ref === href || ref.startsWith(`${href}/`)) ||
    (match?.some((m) => ref === m || ref.startsWith(`${m}/`)) ?? false);

  return (
    <Link
      href={href}
      onClick={(e) => {
        // Only for a plain in-app navigation (not cmd/ctrl/middle-click → new tab).
        if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          setTarget(href);
        }
      }}
      aria-current={active ? "page" : undefined}
      data-active={active}
      className={`nav-link flex items-center gap-3 px-3 py-2.5 text-[15px] transition-colors active:scale-[0.99] ${
        active ? "font-semibold" : "font-medium text-[var(--foreground)]"
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}
