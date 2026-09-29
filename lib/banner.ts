/**
 * How a promo banner is shown.
 *
 * The crop is a rectangle of the original, not a new file: the whole picture
 * stays on disk and the banner is a view of part of it. So re-framing is just
 * new numbers, the original is never lost, and nothing is re-encoded, which
 * means the picture cannot degrade however many times it is adjusted.
 */

/**
 * Every banner is shown at this one shape, on every screen. Designed banners
 * carry their headline in the artwork, so the slot follows the artwork rather
 * than cropping it; one shared shape also means the carousel never changes
 * size between slides. The admin crop tool frames new banners to it.
 */
export const BANNER_ASPECT = 16 / 9;

/** Never taller than this (width / aspect). 16:9 passes through untouched. */
export const BANNER_MIN_ASPECT = 1.7;
/** Never flatter than this, so nothing becomes an unreadable sliver. */
export const BANNER_MAX_ASPECT = 4;
/** Used when a banner has neither a crop nor stored dimensions. */
export const BANNER_FALLBACK_ASPECT = 2.6;
/**
 * A hard ceiling in pixels for a stacked banner (tablets), so a full-width
 * 16:9 picture never pushes the catalogue below the fold. Enforced by
 * limiting the width, which keeps the shape.
 */
export const BANNER_MAX_HEIGHT = 400;

/** The widest a banner of this shape may be drawn and stay inside the ceiling. */
export function bannerMaxWidth(aspect: number): number {
  return Math.round(BANNER_MAX_HEIGHT * aspect);
}

export type Crop = { x: number; y: number; w: number; h: number };

type Shown = {
  image_width?: number | null;
  image_height?: number | null;
  crop?: Crop | null;
};

const clampAspect = (a: number) => Math.min(BANNER_MAX_ASPECT, Math.max(BANNER_MIN_ASPECT, a));

/** The shape of what is actually visible: the crop if there is one, else the picture. */
export function bannerAspect(b: Shown): number {
  const w = b.image_width ?? 0;
  const h = b.image_height ?? 0;
  if (w <= 0 || h <= 0) return BANNER_FALLBACK_ASPECT;
  const c = b.crop;
  if (c && c.w > 0 && c.h > 0) return clampAspect((c.w * w) / (c.h * h));
  return clampAspect(w / h);
}

/** Whether a banner was framed before the shape was locked and needs reframing. */
export function bannerNeedsReframe(b: Shown): boolean {
  // Without its size the editor cannot reopen it, so there is nothing to ask for.
  if (!b.image_width || !b.image_height) return false;
  return Math.abs(bannerAspect(b) - BANNER_ASPECT) > 0.05;
}

/**
 * Position the full picture inside a box so only the crop shows.
 *
 * The image is blown up to `1/crop` of the box and slid so the rectangle's
 * corner lands on the box's corner. Percentages, so it holds at any width.
 */
export function cropStyle(crop?: Crop | null): React.CSSProperties {
  if (!crop || crop.w <= 0 || crop.h <= 0) {
    return { width: "100%", height: "100%", objectFit: "cover" };
  }
  return {
    position: "absolute",
    width: `${100 / crop.w}%`,
    height: `${100 / crop.h}%`,
    left: `${(-crop.x / crop.w) * 100}%`,
    top: `${(-crop.y / crop.h) * 100}%`,
    maxWidth: "none",
    // The box only has the crop's proportions while BANNER_MAX_HEIGHT is not
    // clamping it. On a wide laptop column it does, and without this the image
    // was squashed to fit instead of being trimmed a little further.
    objectFit: "cover",
  };
}
