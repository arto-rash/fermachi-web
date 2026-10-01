"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Banner } from "@/lib/api-types";
import { BANNER_ASPECT, cropStyle } from "@/lib/banner";
import { Icon } from "@/components/ui";

const AUTO_ADVANCE_MS = 5000;
/** How far a swipe must travel to change slide. */
const SWIPE_PX = 50;

/**
 * Promo banner carousel for the top of the dashboard.
 *
 * Every banner shows at one locked shape (BANNER_ASPECT), so the box is simply
 * that shape: nothing is letterboxed, nothing resizes between slides, and the
 * host decides only the width (the home hero gives it a column; on a phone it
 * takes the full width). A banner framed before the
 * shape was locked fills the box, trimmed slightly at the edges.
 *
 * Swipe (or drag with a mouse) to change slides. The arrows appear only on
 * hover, on devices with a mouse: on a touch screen they covered the artwork's
 * own text, and swiping plus the dots already do the job there.
 *
 * Auto-advances every 5s (paused while hovered, focused or swiped). A click
 * opens the banner's link: an in-app path via the router, an external URL in
 * a new tab.
 */
export function BannerCarousel({ banners, className = "" }: { banners: Banner[]; className?: string }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners.length;

  // Wide enough (a laptop's home column): two slides side by side, each still
  // the full locked shape, advancing one at a time. A single full-width 16:9
  // slide would be ~540px tall and push the catalogue off screen.
  const rootRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 880));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const perView = wide && count > 1 ? 2 : 1;
  // Positions the track can rest at (the last one shows the final two slides).
  const stops = Math.max(1, count - perView + 1);

  // Auto-advance, wrapping back to the first slide; held while someone is
  // looking at it.
  useEffect(() => {
    if (stops <= 1 || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % stops), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [stops, paused]);
  const at = Math.min(index, stops - 1);

  // Swipe: the track follows the finger, and a flick past SWIPE_PX (or a
  // quick one) changes slide. A drag must not also count as a click.
  const drag = useRef<{ x: number; y: number; t: number; id: number; moved: boolean } | null>(null);
  const [dx, setDx] = useState(0);
  const suppressClick = useRef(false);

  if (count === 0) return null;

  const go = (next: number) => setIndex(((next % stops) + stops) % stops);

  function onPointerDown(e: React.PointerEvent) {
    if (count <= 1 || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId, moved: false };
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    // A mostly vertical move is the page scrolling: let it go.
    if (!d.moved && Math.abs(my) > Math.abs(mx) && Math.abs(my) > 8) {
      drag.current = null;
      setDx(0);
      return;
    }
    if (!d.moved && Math.abs(mx) > 8) {
      d.moved = true;
      setPaused(true);
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    }
    if (d.moved) setDx(mx);
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    if (d.moved) {
      const mx = e.clientX - d.x;
      const fast = Math.abs(mx) / Math.max(Date.now() - d.t, 1) > 0.5;
      if (Math.abs(mx) > SWIPE_PX || (fast && Math.abs(mx) > 20)) go(at + (mx < 0 ? 1 : -1));
      suppressClick.current = true;
      if (e.pointerType !== "mouse") setPaused(false);
    }
    setDx(0);
  }

  function follow(b: Banner) {
    const link = b.link_url?.trim();
    if (!link) return;
    if (/^https?:\/\//i.test(link)) window.open(link, "_blank", "noopener,noreferrer");
    else router.push(link);
  }

  return (
    <div
      ref={rootRef}
      data-per-view={perView}
      className={`banner-carousel group relative w-full ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      {/* As in the app: the pager bleeds past the page gutter and each slide
          keeps the gutter as padding, so at rest nothing moves and mid-swipe
          the slides have a gap and leave by the screen edge instead of being
          sliced at the gutter. */}
      <div className="relative -mx-4 overflow-hidden min-[600px]:-mx-2">
        <div
          className={`flex touch-pan-y select-none ${dx ? "" : "transition-transform duration-[350ms] ease-out"}`}
          style={{ transform: `translateX(calc(-${(at * 100) / perView}% + ${dx}px))` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={(e) => {
            // The click that ends a drag is not a tap on the banner.
            if (suppressClick.current) {
              suppressClick.current = false;
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          {banners.map((b) => (
            <div key={b.id} className="px-4 min-[600px]:px-2" style={{ flex: `0 0 ${100 / perView}%` }}>
              <button
                type="button"
                onClick={() => follow(b)}
                className="banner-slide relative mx-auto block w-full cursor-pointer overflow-hidden rounded-[20px] bg-[var(--border-soft)] text-left"
                style={{ aspectRatio: String(BANNER_ASPECT) }}
              >
                {/* Only the stored rectangle shows; the whole picture is behind it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image_url} alt={b.title ?? ""} draggable={false} style={cropStyle(b.crop)} />
                {/* Artwork with its own headline turns the caption off. */}
                {b.show_title !== false && b.title && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-[rgba(15,26,20,0.45)] px-4 pb-3 pt-6">
                    <div className="line-clamp-2 text-lg font-extrabold text-white">{b.title}</div>
                  </div>
                )}
              </button>
            </div>
          ))}
        </div>

        {stops > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous"
              onClick={() => go(at - 1)}
              className="banner-arrow absolute left-5 top-1/2 h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-raised)] min-[600px]:left-4"
            >
              <Icon name="chevronForward" size={18} className="rotate-180" />
            </button>
            <button
              type="button"
              aria-label="Next"
              onClick={() => go(at + 1)}
              className="banner-arrow absolute right-5 top-1/2 h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-raised)] min-[600px]:right-4"
            >
              <Icon name="chevronForward" size={18} />
            </button>
          </>
        )}
      </div>

      {stops > 1 && (
        <div className="banner-dots mt-2 flex justify-center">
          {Array.from({ length: stops }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => go(i)}
              // A 24px target around the 6px dot.
              className="grid h-6 place-items-center px-[3px]"
            >
              <span
                className="block h-1.5 rounded-[3px] transition-all duration-[180ms]"
                style={{ width: i === at ? 18 : 6, background: i === at ? "var(--primary)" : "var(--border)" }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
