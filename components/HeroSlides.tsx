"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Banner } from "@/lib/api-types";
import { cropStyle } from "@/lib/banner";
import { Icon } from "@/components/ui";

const AUTO_ADVANCE_MS = 8000;
/** How far a swipe must travel to change slide. */
const SWIPE_PX = 50;

/**
 * The top of Əsas: the photo hero first, then the admin's promo banners, in
 * one box that changes slide every 8 seconds and wraps around.
 *
 * The box is the banner shape (16:9), so a banner shows whole, its own
 * headline included. On a phone the top bar floats over the box and the paper
 * sheet rides up over its foot, so the 16:9 area sits between the two (a
 * blurred copy of the banner fills the bands); a minimum height keeps room for
 * the hero's title and button. With no banners this is just the hero.
 *
 * Swipe (or drag with a mouse) to change slides; arrows on hover with a mouse.
 * Paused while hovered, focused or swiped. A tap on a banner opens its link.
 */
export function HeroSlides({ hero, banners }: { hero: ReactNode; banners: Banner[] }) {
  const router = useRouter();
  const count = banners.length + 1;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number; y: number; t: number; id: number; moved: boolean } | null>(null);
  const [dx, setDx] = useState(0);
  const suppressClick = useRef(false);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [count, paused]);

  // The caller shows a plain PhotoHeader when there are no banners.
  if (banners.length === 0) return <>{hero}</>;

  const go = (next: number) => setIndex(((next % count) + count) % count);

  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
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
      className="hero-slides photo-under-bar group relative -mx-4 -mt-2 overflow-hidden bg-[var(--auth-green)] min-[600px]:-mx-6 lg:mx-0 lg:mt-0 lg:rounded-[22px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div
        className={`flex h-full touch-pan-y select-none ${dx ? "" : "transition-transform duration-[450ms] ease-out"}`}
        style={{ transform: `translateX(calc(-${index * 100}% + ${dx}px))` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          // The click that ends a drag is not a tap on the slide.
          if (suppressClick.current) {
            suppressClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        <div className="h-full w-full shrink-0" aria-hidden={index !== 0 || undefined}>
          {hero}
        </div>
        {banners.map((b, i) => (
          <button
            key={b.id}
            type="button"
            tabIndex={index === i + 1 ? 0 : -1}
            onClick={() => follow(b)}
            className="relative h-full w-full shrink-0 cursor-pointer overflow-hidden text-left"
          >
            {/* The bands around the 16:9 area (phones): the same picture, blurred. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.image_url} alt="" aria-hidden draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-[0.55]" />
            <span className="hero-slide-area absolute inset-x-0 flex items-center">
              <span className="relative block aspect-video w-full overflow-hidden">
                {/* Only the stored rectangle shows; the whole picture is behind it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image_url} alt={b.title ?? ""} draggable={false} style={cropStyle(b.crop)} loading={i === 0 ? "eager" : "lazy"} />
                {/* Artwork with its own headline turns the caption off. */}
                {b.show_title !== false && b.title && (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 block bg-[rgba(15,26,20,0.45)] px-5 pb-4 pt-6 text-lg font-extrabold text-white lg:px-8 lg:text-2xl">
                    <span className="line-clamp-2">{b.title}</span>
                  </span>
                )}
              </span>
            </span>
          </button>
        ))}
      </div>

      <button
        type="button"
        aria-label="Previous"
        onClick={() => go(index - 1)}
        className="banner-arrow absolute left-4 top-1/2 h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[rgba(20,24,14,0.45)] text-white backdrop-blur-sm"
      >
        <Icon name="chevronForward" size={20} className="rotate-180" />
      </button>
      <button
        type="button"
        aria-label="Next"
        onClick={() => go(index + 1)}
        className="banner-arrow absolute right-4 top-1/2 h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[rgba(20,24,14,0.45)] text-white backdrop-blur-sm"
      >
        <Icon name="chevronForward" size={20} />
      </button>

      <div className="hero-slide-dots absolute inset-x-0 flex justify-end px-[18px] lg:justify-center lg:px-0">
        <div className="flex rounded-full bg-[rgba(20,24,14,0.35)] px-1.5 backdrop-blur-sm">
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slide ${i + 1}`}
              aria-current={i === index || undefined}
              onClick={() => go(i)}
              // A 24px target around the 6px dot.
              className="grid h-6 place-items-center px-[3px]"
            >
              <span
                className="block h-1.5 rounded-[3px] transition-all duration-[180ms]"
                style={{ width: i === index ? 18 : 6, background: i === index ? "#fff" : "rgba(255,255,255,0.5)" }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
