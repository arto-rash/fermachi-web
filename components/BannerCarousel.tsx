"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Banner } from "@/lib/api-types";
import { BANNER_MAX_HEIGHT, carouselAspect, cropStyle } from "@/lib/banner";

const AUTO_ADVANCE_MS = 5000;

/**
 * Promo banner carousel for the top of the dashboard.
 *
 * Banners are drawn for a phone, so they always show whole and never change
 * size under the reader. Below `lg` the box takes the banner's own shape. With
 * `fill` on a laptop it fills the cell its host gives it (the ⅔ column of the
 * home hero), and a blurred copy of the picture pads whatever the picture does
 * not cover.
 *
 * Auto-advances every 5s (paused while hovered or focused). A click opens the
 * banner's link: an in-app path via the router, an external URL in a new tab.
 */
export function BannerCarousel({ banners, fill = false }: { banners: Banner[]; fill?: boolean }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [wide, setWide] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const count = banners.length;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);

  // Auto-advance, wrapping back to the first slide; held while someone is
  // looking at it.
  useEffect(() => {
    if (count <= 1 || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  // One shape for the whole carousel, set by the tallest banner, so rotating
  // slides never resize the page.
  const aspect = carouselAspect(banners);
  const filling = fill && wide;
  const width = size.w;
  const boxH = filling ? size.h : width ? Math.min(width / aspect, BANNER_MAX_HEIGHT) : 0;

  // The picture's own box: the largest rectangle of its proportions that fits.
  const picH = width && boxH ? Math.min(boxH, width / aspect) : 0;
  const pic = { width: picH * aspect, height: picH };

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
      className={`group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[#eef1ea] shadow-sm ${filling ? "h-full min-h-[220px]" : ""}`}
      style={filling ? undefined : { height: width ? boxH : undefined, aspectRatio: width ? undefined : String(aspect) }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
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
            {picH > 0 && (
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
                style={pic}
              >
                {/* Only the stored rectangle shows; the whole picture is behind it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image_url} alt={b.title ?? ""} style={cropStyle(b.crop)} />
              </div>
            )}
            {/* A bottom shade that carries the title. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent px-5 pb-3 pt-12 flex items-end">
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
