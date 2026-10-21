"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * A popover that floats over everything: rendered in a portal with fixed
 * positioning from its anchor's rect, so a dialog, a sheet or the app shell's
 * `overflow-hidden` scroller never clips it. Below the anchor when there is
 * room, else above; kept in place on scroll and resize.
 *
 * Closes on a mousedown outside the anchor and the popover, and on Escape.
 * Escape is caught first (window, capture phase) so the sheet or dialog
 * around the field stays open.
 */
export function usePopover<A extends HTMLElement = HTMLElement>({
  open,
  onClose,
  width = "anchor",
  minWidth = 240,
  estHeight = 320,
  gap = 6,
}: {
  open: boolean;
  onClose: () => void;
  /** "anchor" matches the anchor's width; a number is a fixed width. */
  width?: "anchor" | number;
  minWidth?: number;
  estHeight?: number;
  gap?: number;
}) {
  const anchorRef = useRef<A>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  const place = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const m = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(vw - 2 * m, width === "anchor" ? Math.max(r.width, minWidth) : width);
    const left = Math.max(m, Math.min(r.left, vw - w - m));
    const h = popRef.current?.offsetHeight ?? estHeight;
    let top = r.bottom + gap;
    if (top + h > vh - m) {
      const above = r.top - gap - h;
      top = above > m ? above : Math.max(m, vh - h - m);
    }
    setPos({ top, left, width: w });
  }, [width, minWidth, estHeight, gap]);

  useLayoutEffect(() => {
    if (!open) return;
    // Before paint, so a stale position from the last opening never shows.
    place();
    // Again once the popover has its real height (flip needs it).
    const raf = requestAnimationFrame(place);
    const onMove = () => place();
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (anchorRef.current?.contains(t) || popRef.current?.contains(t)) return;
      closeRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      closeRef.current();
    };
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open, place]);

  // Above Sheet (z-50) and the app's dialogs.
  const style: CSSProperties = {
    position: "fixed",
    zIndex: 120,
    top: open && pos ? pos.top : -9999,
    left: open && pos ? pos.left : -9999,
    width: pos?.width,
    visibility: open && pos ? "visible" : "hidden",
  };

  return { anchorRef, popRef, style, place };
}

/** The panel every popover shares: card, border, 16px radius (flat, no shadow, like the rest of Tarla). */
export const POPOVER_PANEL = "animate-pop rounded-[16px] border border-[var(--border)] bg-[var(--card)]";
