/**
 * How a promo banner is shown.
 *
 * The crop is a rectangle of the original, not a new file: the whole picture
 * stays on disk and the banner is a view of part of it. So re-framing is just
 * new numbers, the original is never lost, and nothing is re-encoded, which
 * means the picture cannot degrade however many times it is adjusted.
 */

/** Never taller than this (width / aspect). 16:9 passes through untouched. */
export const BANNER_MIN_ASPECT = 1.7;
/** Never flatter than this, so nothing becomes an unreadable sliver. */
export const BANNER_MAX_ASPECT = 4;
/** Used when a banner has neither a crop nor stored dimensions. */
export const BANNER_FALLBACK_ASPECT = 2.6;
/**
 * A hard ceiling in pixels. Without it a tall picture on a wide screen would
 * push the whole catalogue below the fold.
 *
 * It is enforced by limiting the banner's *width*, not its height. Capping the
 * height meant the slot stopped matching the picture's proportions exactly
 * where the column is widest, so the same banner showed whole on a phone and
 * cropped by a third on a laptop. Bounding the width keeps one ratio on every
 * screen; a very wide column simply leaves the banner some room either side.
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

/**
 * One box for the whole carousel, set by the tallest banner in it, so the page
 * does not jump as the slides rotate. A lone banner gets exactly its own shape.
 */
export function carouselAspect(banners: Shown[]): number {
  if (banners.length === 0) return BANNER_FALLBACK_ASPECT;
  return Math.min(...banners.map(bannerAspect));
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
