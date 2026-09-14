/**
 * The promo banner's shape, in one place.
 *
 * There used to be three: 3.4:1 on desktop web, 2.6:1 on narrow web and 2.4:1
 * in the app. No single upload could satisfy all three, and the admin form
 * previewed a ratio the desktop did not render, so what you framed was never
 * what shipped. One shape everywhere is what makes the crop tool honest.
 */
export const BANNER_ASPECT = 2.6;

/** What the cropper writes. Wide enough to stay sharp, small enough to upload fast. */
export const BANNER_OUTPUT_WIDTH = 1560;
export const BANNER_OUTPUT_HEIGHT = Math.round(BANNER_OUTPUT_WIDTH / BANNER_ASPECT);
