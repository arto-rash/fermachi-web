"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Banner } from "@/lib/api-types";
import { BANNER_ASPECT, BANNER_MAX_HEIGHT, cropStyle } from "@/lib/banner";

const AUTO_ADVANCE_MS = 5000;

/**
 * Promo banner carousel for the top of the dashboard.
 *
 * Every banner shows at one locked shape (BANNER_ASPECT), so the box is simply
 * that shape: nothing is letterboxed, nothing resizes between slides, and the
 * host decides only the width (the home hero gives it a column; stacked, it
 * takes the full width up to BANNER_MAX_HEIGHT). A banner framed before the
 * shape was locked fills the box, trimmed slightly at the edges.
 *
 * Auto-advances every 5s (paused while hovered or focused). A click opens the
 * banner's link: an in-app path via the router, an external URL in a new tab.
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

  if (count === 0) return null;

  const go = (next: number) => setIndex(((next % count) + count) % count);

  function follow(b: Banner) {
    const link = b.link_url?.trim();
    if (!link) return;
    if (/^https?:\/\//i.test(link)) window.open(link, "_blank", "noopener,noreferrer");
    else router.push(link);
  }

  return (
    <div
      className={`group relative w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#eef1ea] shadow-sm ${className}`}
      style={{ aspectRatio: String(BANNER_ASPECT), maxWidth: Math.round(BANNER_MAX_HEIGHT * BANNER_ASPECT) }}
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
            {/* Only the stored rectangle shows; the whole picture is behind it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.image_url} alt={b.title ?? ""} style={cropStyle(b.crop)} />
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
