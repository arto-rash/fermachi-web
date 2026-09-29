"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Banner } from "@/lib/api-types";
import { BANNER_ASPECT, cropStyle } from "@/lib/banner";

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

  // Auto-advance, wrapping back to the first slide; held while someone is
  // looking at it.
  useEffect(() => {
    if (count <= 1 || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [count, paused]);

  // Swipe: the track follows the finger, and a flick past SWIPE_PX (or a
  // quick one) changes slide. A drag must not also count as a click.
  const drag = useRef<{ x: number; y: number; t: number; id: number; moved: boolean } | null>(null);
  const [dx, setDx] = useState(0);
  const suppressClick = useRef(false);

  if (count === 0) return null;

  const go = (next: number) => setIndex(((next % count) + count) % count);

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
      if (Math.abs(mx) > SWIPE_PX || (fast && Math.abs(mx) > 20)) go(index + (mx < 0 ? 1 : -1));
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
      className={`banner-carousel group relative w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#eef1ea] shadow-sm ${className}`}
      style={{ aspectRatio: String(BANNER_ASPECT) }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div
        className={`flex h-full touch-pan-y select-none ${dx ? "" : "transition-transform duration-500 ease-out"}`}
        style={{ transform: `translateX(calc(-${index * 100}% + ${dx}px))` }}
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
          <button
            key={b.id}
            type="button"
            onClick={() => follow(b)}
            className="relative block h-full overflow-hidden text-left"
            style={{ flex: "0 0 100%" }}
          >
            {/* Only the stored rectangle shows; the whole picture is behind it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.image_url} alt={b.title ?? ""} draggable={false} style={cropStyle(b.crop)} />
            {/* Designed artwork carries its own headline, so the caption is optional. */}
            {b.show_title !== false && b.title && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end bg-gradient-to-t from-black/60 via-black/20 to-transparent px-5 pb-3 pt-12">
                <div className="font-bold text-white drop-shadow-sm text-base sm:text-xl">{b.title}</div>
              </div>
            )}
          </button>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous"
            onClick={() => go(index - 1)}
            className="banner-arrow absolute left-3 top-1/2 -translate-y-1/2 grid place-items-center h-9 w-9 rounded-full glass-strong text-[var(--foreground)] text-xl leading-none hover:scale-105 transition"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={() => go(index + 1)}
            className="banner-arrow absolute right-3 top-1/2 -translate-y-1/2 grid place-items-center h-9 w-9 rounded-full glass-strong text-[var(--foreground)] text-xl leading-none hover:scale-105 transition"
          >
            ›
          </button>
          <div className="absolute bottom-3 right-5 flex gap-1.5">
            {banners.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => go(i)}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: i === index ? 18 : 6,
                  background: i === index ? "#fff" : "rgba(255,255,255,0.6)",
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
