"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Mobile navigation drawer. Renders a hamburger button (visible below `lg`)
 * that slides in a panel containing the same sidebar nav used on desktop.
 * Closes on route change, Escape, or tapping the backdrop.
 */
export function MobileSidebar({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close whenever the route changes (i.e. after tapping a nav link).
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While open: lock body scroll and allow Escape to dismiss.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="lg:hidden -ml-1 inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--foreground)] hover:bg-[#eef1ea] active:scale-95"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 animate-fade"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <aside className="animate-drawer absolute inset-y-0 left-0 w-72 max-w-[82%] bg-white border-r border-[var(--border)] flex flex-col shadow-xl">
            {children}
          </aside>
        </div>
      )}
    </>
  );
}
