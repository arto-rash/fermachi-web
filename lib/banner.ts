/**
 * How tall a promo banner is allowed to be.
 *
 * The slot used to be one fixed ratio, which centre-cropped every upload: a
 * 16:9 image lost a third of its height and the admin had no say in it. The
 * slot follows the picture instead, between two limits, so a banner that is
 * already a sensible shape is shown whole.
 */

/** Never taller than this (width / aspect). 16:9 passes through untouched. */
export const BANNER_MIN_ASPECT = 1.7;
/** Never flatter than this, so nothing becomes an unreadable sliver. */
export const BANNER_MAX_ASPECT = 4;
/** Used when a banner predates stored dimensions. */
export const BANNER_FALLBACK_ASPECT = 2.6;
/**
 * A hard ceiling in pixels. Without it a tall picture on a wide screen would
 * push the whole catalogue below the fold.
 */
export const BANNER_MAX_HEIGHT = 400;

/** What the cropper writes when a picture has to be reshaped to fit. */
export const BANNER_OUTPUT_WIDTH = 1560;

type Sized = { image_width?: number | null; image_height?: number | null };

/** The picture's own ratio, held between the limits above. */
export function bannerAspect(b: Sized): number {
  const w = b.image_width ?? 0;
  const h = b.image_height ?? 0;
  if (w <= 0 || h <= 0) return BANNER_FALLBACK_ASPECT;
  return Math.min(BANNER_MAX_ASPECT, Math.max(BANNER_MIN_ASPECT, w / h));
}

/**
 * One box for the whole carousel, set by the tallest banner in it, so the page
 * does not jump as the slides rotate. A lone banner therefore gets exactly its
 * own shape.
 */
export function carouselAspect(banners: Sized[]): number {
  if (banners.length === 0) return BANNER_FALLBACK_ASPECT;
  return Math.min(...banners.map(bannerAspect));
}

/** True when a picture has to be reshaped, i.e. the cropper is worth showing. */
export function needsCrop(width: number, height: number): boolean {
  if (width <= 0 || height <= 0) return false;
  const a = width / height;
  return a < BANNER_MIN_ASPECT || a > BANNER_MAX_ASPECT;
}
