"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * The app's modal bottom sheet (drag handle, radius 28, scrolls when tall); a
 * centred dialog from 600px up. Closes on the scrim and on Escape.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center min-[600px]:items-center min-[600px]:p-6" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 animate-fade bg-[var(--scrim)]" />
      <div className="animate-sheet relative max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] bg-[var(--card)] px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-3 min-[600px]:max-w-lg min-[600px]:rounded-[28px] min-[600px]:px-6 min-[600px]:pt-6">
        <span className="mx-auto mb-3 block h-1 w-9 rounded-full bg-[var(--border)] min-[600px]:hidden" />
        {title && <h2 className="mb-3 text-lg font-extrabold">{title}</h2>}
        {children}
      </div>
    </div>,
    document.body,
  );
}
