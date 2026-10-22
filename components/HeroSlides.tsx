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
 * The top of Əsas: the photo hero and the admin's promo banners.
 *
 * - Phones, tablets and small laptops: the hero alone (as in the app); the
 *   banners follow as their own card at the top of the sheet (BannerCard).
 * - Wide laptops (xl): side by side. The hero stays put on the left and only
 *   the banners slide, in a 16:9 card on the right.
 *
 * `hero` is the standalone header, `heroFill` the same one filling the split's
 * left cell. The hidden one is display:none, out of the page and the a11y tree.
 */
export function HeroSlides({ hero, heroFill, banners }: { hero: ReactNode; heroFill: ReactNode; banners: Banner[] }) {
  if (banners.length === 0) return <>{hero}</>;
  return (
    <>
      <div className="xl:hidden">{hero}</div>
      <div className="hero-split hidden grid-cols-2 gap-4 xl:grid">
        <div className="overflow-hidden rounded-[22px]">{heroFill}</div>
        <Slider
          className="aspect-video rounded-[22px]"
          dotsClassName="top-3 justify-end px-3"
          slides={banners.map((b, i) => <BannerSlide key={b.id} banner={b} eager={i === 0} />)}
          links={banners}
        />
      </div>
    </>
  );
}

/**
 * The banners as a rounded 16:9 card under the hero, below xl (the app's
 * layout). Wide laptops show them beside the hero instead.
 */
export function BannerCard({ banners }: { banners: Banner[] }) {
  if (banners.length === 0) return null;
  return (
    <div className="banner-card mb-6 xl:hidden">
      <Slider
        className="aspect-video rounded-[20px]"
        dotsClassName="bottom-2 justify-center"
        slides={banners.map((b, i) => <BannerSlide key={b.id} banner={b} eager={i === 0} />)}
        links={banners}
      />
    </div>
  );
}

/**
 * One banner: the stored 16:9 crop, whole, centred in its slot; the same
 * picture blurred behind fills any space around it.
 */
function BannerSlide({ banner: b, eager }: { banner: Banner; eager: boolean }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b.image_url} alt="" aria-hidden draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-[0.55]" />
      <span className="hero-slide-area absolute inset-x-0 grid place-items-center">
        <span className="hero-slide-fit relative block overflow-hidden">
          {/* Only the stored rectangle shows; the whole picture is behind it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.image_url} alt={b.title ?? ""} draggable={false} style={cropStyle(b.crop)} loading={eager ? "eager" : "lazy"} />
          {/* Artwork with its own headline turns the caption off. */}
          {b.show_title !== false && b.title && (
            <span className="pointer-events-none absolute inset-x-0 bottom-0 block bg-[rgba(15,26,20,0.45)] px-5 pb-4 pt-6 text-lg font-extrabold text-white lg:px-8 lg:text-2xl">
              <span className="line-clamp-2">{b.title}</span>
            </span>
          )}
        </span>
      </span>
    </>
  );
}

/**
 * A box of slides that changes every 8 seconds and wraps around. Swipe (or
 * drag with a mouse) to change; arrows on hover with a mouse. Paused while
 * hovered, focused or swiped. A tap on a banner slide opens its link.
 */
function Slider({
  slides,
  links,
  className,
  dotsClassName,
}: {
  slides: ReactNode[];
  /** The banner behind each slide (null for the hero), for its link. */
  links: (Banner | null)[];
  className: string;
  dotsClassName: string;
}) {
  const router = useRouter();
  const count = slides.length;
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

  const go = (next: number) => setIndex(((next % count) + count) % count);

  function onPointerDown(e: React.PointerEvent) {
    if (count <= 1) return;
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
      className={`group relative overflow-hidden bg-[var(--auth-green)] ${className}`}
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
        {slides.map((slide, i) => {
          const b = links[i];
          return b ? (
            <button
              key={i}
              type="button"
              tabIndex={index === i ? 0 : -1}
              onClick={() => follow(b)}
              className="relative h-full w-full shrink-0 cursor-pointer overflow-hidden text-left"
            >
              {slide}
            </button>
          ) : (
            <div key={i} className="h-full w-full shrink-0" aria-hidden={index !== i || undefined}>
              {slide}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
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

          <div className={`absolute inset-x-0 flex ${dotsClassName}`}>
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
        </>
      )}
    </div>
  );
}
