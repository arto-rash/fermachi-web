"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Banner } from "@/lib/api-types";
import { BANNER_MAX_HEIGHT, carouselAspect, cropStyle } from "@/lib/banner";

const AUTO_ADVANCE_MS = 5000;
/** The resting strip's height, as a share of the column width, within bounds. */
const STRIP_RATIO = 1 / 9;
const STRIP_MIN = 96;
const STRIP_MAX = 150;

/**
 * Promo banner carousel for the top of the dashboard.
 *
 * On a laptop it rests as a narrow strip across the whole column, shaded at the
 * bottom, so the catalogue starts above the fold. Hovering (or tabbing into it)
 * opens the whole picture at its own proportions; a blurred copy fills the
 * sides of a column wider than the picture. Touch screens have no hover and a
 * narrow column where the full banner is already short, so they always see it
 * whole.
 *
 * Auto-advances every 5s (paused while open). A click opens the banner's link:
 * an in-app path via the router, an external URL in a new tab.
 */
export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(0);
  const [canHover, setCanHover] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const count = banners.length;

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setCanHover(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);

  // Auto-advance, wrapping back to the first slide. Held while someone is
  // looking at the opened banner.
  useEffect(() => {
    if (count <= 1 || open) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [count, open]);

  if (count === 0) return null;

  // One shape for the whole carousel, set by the tallest banner, so rotating
  // slides never resize the page under the reader.
  const aspect = carouselAspect(banners);
  const fullH = width ? Math.min(width / aspect, BANNER_MAX_HEIGHT) : 0;
  const stripH = Math.min(STRIP_MAX, Math.max(STRIP_MIN, width * STRIP_RATIO));
  // Collapse only where it saves real space and a pointer can open it again.
  const collapsible = canHover && fullH > stripH * 1.4;
  const expanded = !collapsible || open;
  const height = width ? (expanded ? fullH : stripH) : undefined;

  // The picture's own box. Open: exactly its proportions at the full height.
  // Resting: as wide as the column and pinned to the top, so the strip shows
  // the top of the picture (where headlines sit) rather than a squashed or
  // letterboxed one. Open, the box is exactly the banner's height, so the
  // same top anchor is also centred.
  const pic = expanded
    ? { width: fullH * aspect, height: fullH }
    : { width, height: width / aspect };

  const go = (next: number) => setIndex(((next % count) + count) % count);

  function follow(b: Banner) {
    const link = b.link_url?.trim();
    if (!link) return;
    if (/^https?:\/\//i.test(link)) window.open(link, "_blank", "noopener,noreferrer");
    else router.push(link);
  }

  return (
    <div
      ref={boxRef}
      className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[#eef1ea] shadow-sm transition-[height,box-shadow] duration-500 ease-out hover:shadow-lg"
      style={{ height, aspectRatio: width ? undefined : String(aspect) }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <div
        className="flex h-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {banners.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => follow(b)}
            className="relative block h-full overflow-hidden text-left"
            style={{ flex: "0 0 100%" }}
          >
            {/* Fills the sides when the column is wider than the picture. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={b.image_url}
              alt=""
              aria-hidden
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl"
            />
            {width > 0 && (
              <div
                className="absolute left-1/2 top-0 -translate-x-1/2 overflow-hidden transition-[width,height] duration-500 ease-out"
                style={pic}
              >
                {/* Only the stored rectangle shows; the whole picture is behind it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image_url} alt={b.title ?? ""} style={cropStyle(b.crop)} />
              </div>
            )}
            {/* The strip's bottom shade, which also carries the title. It
                lightens once the banner opens so the picture reads whole. */}
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-5 pb-3 transition-opacity duration-500 ${
                expanded ? "pt-12 opacity-80" : "top-0 pt-0 opacity-100"
              } flex items-end`}
            >
              {b.title && (
                <div className="font-bold text-white drop-shadow-sm text-base sm:text-xl">{b.title}</div>
              )}
            </div>
          </button>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous"
            onClick={() => go(index - 1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 grid place-items-center h-9 w-9 rounded-full glass-strong text-[var(--foreground)] text-xl leading-none hover:scale-105 transition"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={() => go(index + 1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 grid place-items-center h-9 w-9 rounded-full glass-strong text-[var(--foreground)] text-xl leading-none hover:scale-105 transition"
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
