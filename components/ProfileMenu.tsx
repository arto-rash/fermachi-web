"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Avatar } from "./ui";
import { useT } from "./LocaleProvider";
import { logoutAction } from "@/lib/auth-actions";

const PROFILE_D = "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0";
const SUPPORT_D =
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5.6 5.6l3.2 3.2m6.4 6.4 3.2 3.2m0-12.8-3.2 3.2m-6.4 6.4-3.2 3.2";
const SIGNOUT_D = "M16 17l5-5-5-5M21 12H9M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7";

function MenuIcon({ d }: { d: string }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/**
 * The account menu in the top bar: a single avatar button that opens a dropdown
 * with the user's identity + a few account links and sign-out. Replaces the old
 * scattered avatar + name + sign-out row. Mirrors NotificationsBell's
 * outside-click/ESC pattern.
 */
export function ProfileMenu({
  name,
  region,
  country,
  color,
  avatarUrl,
}: {
  name: string;
  region?: string | null;
  country?: string | null;
  color: string;
  avatarUrl?: string | null;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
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

  const place = [region, country ? country.toUpperCase() : null].filter(Boolean).join(" · ");

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t.nav.profile}
        aria-expanded={open}
        className="flex items-center gap-1 rounded-full p-0.5 hover:bg-[var(--border-soft)] transition-colors"
      >
        <Avatar name={name} color={color} size={32} src={avatarUrl} />
        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden
          className={`mr-0.5 text-[var(--muted)] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-2 w-60 max-w-[92vw] card shadow-lg z-50 overflow-hidden animate-pop">
          <div className="px-4 py-3 flex items-center gap-3 border-b">
            <Avatar name={name} color={color} size={38} src={avatarUrl} />
            <div className="min-w-0">
              <div className="font-semibold text-sm truncate">{name}</div>
              {place && <div className="text-[11px] text-[var(--muted)] truncate">{place}</div>}
            </div>
          </div>

          <div className="py-1">
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-[var(--border-soft)] transition-colors"
            >
              <MenuIcon d={PROFILE_D} />
              {t.nav.profile}
            </Link>
            <Link
              href="/support"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-[var(--border-soft)] transition-colors"
            >
              <MenuIcon d={SUPPORT_D} />
              {t.nav.support}
            </Link>
          </div>

          <div className="py-1 border-t">
            <form action={logoutAction}>
              <button
                type="submit"
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-left text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
              >
                <MenuIcon d={SIGNOUT_D} />
                {t.common.signOut}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
