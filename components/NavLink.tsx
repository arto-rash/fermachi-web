"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useNavActive } from "./NavActive";

export function NavLink({
  href,
  icon,
  exact = false,
  match,
  count,
  plain = false,
  children,
}: {
  href: string;
  icon?: ReactNode;
  exact?: boolean;
  /** Extra path prefixes that also light this item up (e.g. a sub-flow that
   *  lives under a different route, like booking under Discover). */
  match?: string[];
  /** Work waiting behind this item (admin inbox); hidden at zero. */
  count?: number;
  /** Never highlighted (a mode switch, not a place). */
  plain?: boolean;
  children: ReactNode;
}) {
  const { target, setTarget, pathname } = useNavActive();
  // While a click's navigation is still in flight, highlight against the
  // optimistic target so the indicator moves instantly; otherwise use the
  // committed pathname.
  const ref = target ?? pathname;
  const active =
    !plain &&
    ((exact ? ref === href : ref === href || ref.startsWith(`${href}/`)) ||
      (match?.some((m) => ref === m || ref.startsWith(`${m}/`)) ?? false));

  return (
    <Link
      href={href}
      // Full prefetch (data included): these pages are dynamic, which Next
      // only prefetches up to a loading boundary by default — so every first
      // click was a full server roundtrip. Runs in production builds only.
      // Query-string routes are excluded: /ai?new=1 CREATES a conversation on
      // render, and prefetching it would spawn ghost chats on every load.
      prefetch={href.includes("?") ? false : true}
      onClick={(e) => {
        // Only for a plain in-app navigation (not cmd/ctrl/middle-click → new tab).
        if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          // A link to the page we're already on does not change the pathname, so
          // the "navigation committed" effect never fires to clear the target —
          // starting the overlay here would spin it forever. Skip those.
          if (href.split(/[?#]/)[0] !== pathname) setTarget(href);
        }
      }}
      aria-current={active ? "page" : undefined}
      data-active={active}
      className={`nav-link flex items-center gap-3 px-3 py-2.5 text-[15px] transition-colors active:scale-[0.99] ${
        // Unselected items are muted, as in the app's rail; the active one is
        // the green pill (.nav-link[data-active] in globals.css).
        active ? "font-semibold" : "font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
      }`}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {!!count && count > 0 && (
        <span
          className="min-w-6 rounded-full bg-[var(--danger)] px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums leading-none text-[var(--card)]"
          aria-label={String(count)}
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
