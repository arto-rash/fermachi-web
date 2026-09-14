"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Banner } from "@/lib/api-types";
import { bannerMaxWidth, carouselAspect, cropStyle } from "@/lib/banner";

const AUTO_ADVANCE_MS = 5000;

/**
 * Promo banner carousel for the top of the dashboard. Web gets prev/next
 * buttons and clickable dots; it also auto-advances every 5s. A click opens the
 * banner's link (an in-app path via the router, or an external URL in a new
 * tab). Renders nothing when there are no active banners.
 */
export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const count = banners.length;

  // Auto-advance, wrapping back to the first slide.
  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [count]);

  if (count === 0) return null;

  // One box for the whole strip, set by the tallest banner, so rotating slides
  // never resize the page under the reader. A lone banner gets its own shape.
  const aspect = carouselAspect(banners);

  const go = (next: number) => setIndex(((next % count) + count) % count);

  function open(b: Banner) {
    const link = b.link_url?.trim();
    if (!link) return;
    if (/^https?:\/\//i.test(link)) window.open(link, "_blank", "noopener,noreferrer");
    else router.push(link);
  }

  return (
    // Bounded by width so the ratio holds on every screen; centred, because a
    // column wider than this leaves room on both sides.
    <div
      className="relative mx-auto overflow-hidden rounded-2xl border border-[var(--border)]"
      style={{ maxWidth: bannerMaxWidth(aspect) }}
    >
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {banners.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => open(b)}
            className="relative block text-left"
            style={{ flex: "0 0 100%" }}
          >
            <div className="relative w-full bg-[#eef1ea]" style={{ aspectRatio: String(aspect) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {/* Only the stored rectangle shows; the whole picture is behind it. */}
              <img src={b.image_url} alt={b.title ?? ""} style={cropStyle(b.crop)} />
              {b.title && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-5 pb-4 pt-12">
                  <div className="text-white font-bold text-lg sm:text-2xl drop-shadow-sm">
                    {b.title}
                  </div>
                </div>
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
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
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
