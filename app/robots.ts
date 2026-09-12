import type { MetadataRoute } from "next";
import { PRIVATE_PATHS, SITE_URL } from "@/lib/site";

/**
 * Emitted at /robots.txt, which this app never served: the marketing site that
 * used to own the apex had one, and it went away with it.
 *
 * The catalogue is public and worth crawling. Everything behind the login wall
 * is not, and neither are the auth screens, which carry a `?next=` parameter
 * that would otherwise multiply one page into hundreds of URLs.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // A Disallow is a prefix match, so "/login" already covers "/login/" and
      // "/login?next=...". Listing both would only make the file noisier.
      disallow: PRIVATE_PATHS,
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
