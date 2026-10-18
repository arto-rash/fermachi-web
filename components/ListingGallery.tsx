"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui";
import { PhotoPlaceholder, tintFor } from "@/components/ListingCard";
import type { Scene } from "@/components/placeholder-art";

/**
 * The app's ListingGallery: photos side by side that swipe (native scroll
 * snapping), white dots on the picture, and arrows on hover for a mouse.
 * Contained, never cropped; the placeholder when there's no photo.
 */
export function ListingGallery({
  photos,
  type,
  alt,
  noPhotoLabel,
  scene,
  className = "",
  cover = false,
}: {
  photos: string[];
  type: string;
  /** What to draw when there's no photo (sceneFor). */
  scene?: Scene;
  alt: string;
  noPhotoLabel: string;
  className?: string;
  /** Fill the frame (our own photos, E · Tarla) instead of showing them whole. */
  cover?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  if (photos.length === 0) {
    return (
      <div className={`overflow-hidden bg-[var(--border-soft)] ${className}`}>
        <PhotoPlaceholder tint={tintFor(type)} scene={scene} label={noPhotoLabel} />
      </div>
    );
  }

  return (
    <div className={`group relative overflow-hidden bg-[var(--border-soft)] ${className}`}>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1)));
        }}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto"
      >
        {photos.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={p}
            alt={alt}
            draggable={false}
            className={`h-full w-full shrink-0 snap-center ${cover ? "object-cover" : "object-contain"}`}
          />
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-9 flex justify-center gap-[5px] lg:bottom-3">
            {photos.map((_, i) => (
              <span
                key={i}
                className="h-1.5 rounded-[3px] transition-all duration-[180ms]"
                style={{ width: i === index ? 18 : 6, background: i === index ? "#fff" : "rgba(255,255,255,0.55)" }}
              />
            ))}
          </div>
          {index > 0 && (
            <button
              type="button"
              aria-label="Previous"
              onClick={() => go(index - 1)}
              className="banner-arrow absolute left-3 top-1/2 h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-raised)] group-hover:opacity-100"
            >
              <Icon name="chevronForward" size={18} className="rotate-180" />
            </button>
          )}
          {index < photos.length - 1 && (
            <button
              type="button"
              aria-label="Next"
              onClick={() => go(index + 1)}
              className="banner-arrow absolute right-3 top-1/2 h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-raised)] group-hover:opacity-100"
            >
              <Icon name="chevronForward" size={18} />
            </button>
          )}
        </>
      )}
    </div>
  );
}
