"use client";

import { useT } from "@/components/LocaleProvider";
import type { GuestReason } from "@/lib/guest";

/**
 * One line telling a bounced visitor why they're here ("to order, sign in
 * first"). Without it the auth screen reads as a wall; with it, as a step.
 */
export function AuthReason({ reason }: { reason?: GuestReason }) {
  const t = useT();
  if (!reason) return null;
  const text = t.guest.reason[reason];
  if (!text) return null;
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-[var(--primary-soft)] px-3.5 py-2.5 text-sm text-[var(--foreground)]">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="mt-0.5 shrink-0 text-[var(--primary)]"
        aria-hidden
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8h.01M11 12h1v4h1" />
      </svg>
      <span>{text}</span>
    </div>
  );
}
