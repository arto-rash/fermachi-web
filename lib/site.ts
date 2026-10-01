/**
 * Canonical site identity, shared by metadata, robots and the sitemap.
 *
 * The app serves the public marketplace from the apex. Three other hosts
 * (www, both .az names, app.fermachi.com) redirect here, so every page has to
 * name this one as its canonical or Google picks a winner on its own.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fermachi.com";
export const SITE_NAME = "Fermachi";

/**
 * Areas behind the login wall, or too thin to be worth a search result.
 * `/delete-account` is deliberately absent: Google Play requires a publicly
 * reachable account-deletion page, so it has to stay crawlable.
 */
export const PRIVATE_PATHS = [
  "/farmer",
  "/bookings",
  "/book",
  "/listings",
  "/farms",
  "/equipment",
  "/requests",
  "/auctions/mine",
  "/admin",
  "/messages",
  "/profile",
  "/support",
  "/notifications",
  "/login",
  "/register",
  "/forgot-password",
  "/pay",
  "/ai",
];

/** Absolute URL for a path, for canonicals and the sitemap. */
export function abs(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
