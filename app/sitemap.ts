import type { MetadataRoute } from "next";
import { abs } from "@/lib/site";
// HƏRRAC (disabled): restore listAuctions in this import.
// MARKET (disabled): import { searchListings } from "@/lib/services";
import { getNews } from "@/lib/news-feed";

/**
 * Emitted at /sitemap.xml.
 *
 * Imported partner rows are left out on purpose: their page is a stub that
 * links out to the partner, so it is not ours to have indexed. Rebuilt every
 * six hours, which is often enough for a catalogue that turns over in days.
 */
export const revalidate = 21600;

/** The sitemap protocol caps a file at 50,000 URLs; stay well inside it. */
// MARKET (disabled): const MAX_LISTINGS = 5000;
// MARKET (disabled): const PER_PAGE = 100;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    // The apex is the marketplace for guests and members (only admins are
    // sent to their console), so it is the front door for a crawler too.
    { url: abs("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    // HƏRRAC (disabled): { url: abs("/auctions"), lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: abs("/blog"), lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: abs("/terms"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: abs("/privacy"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    // Google Play requires a publicly reachable account-deletion page.
    { url: abs("/delete-account"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  // MARKET (disabled): listing pages are parked; restore this loop with them.
  const listings: MetadataRoute.Sitemap = [];
  // try {
  //   for (let page = 1; listings.length < MAX_LISTINGS; page++) {
  //     // `source` keeps the partner rows out server-side. Without it this pages
  //     // through tens of thousands of imports to find our own few hundred.
  //     const res = await searchListings({ source: "fermachi", per_page: PER_PAGE, page });
  //     const rows = res.data ?? [];
  //     for (const l of rows) {
  //       if (l.is_external) continue;
  //       listings.push({
  //         url: abs(`/marketplace/${l.id}`),
  //         changeFrequency: "weekly",
  //         priority: 0.6,
  //       });
  //     }
  //     if (rows.length < PER_PAGE || page >= res.meta.last_page) break;
  //   }
  // } catch {
  //   // fall through with whatever was collected
  // }

  // HƏRRAC (disabled): live lots, restore to list them again.
  const auctions: MetadataRoute.Sitemap = [];
  // try {
  //   const res = await listAuctions({ status: "live", per_page: 100 });
  //   for (const a of res.data ?? []) {
  //     auctions.push({
  //       url: abs(`/auctions/${a.id}`),
  //       lastModified: now,
  //       // A lot's price moves with every bid, right up to the close.
  //       changeFrequency: "hourly",
  //       priority: 0.8,
  //     });
  //   }
  // } catch {
  //   // fall through
  // }

  // The news section carries URLs that were indexed under the old marketing
  // site, so they belong in the sitemap rather than being left to be re-found.
  let newsPages: MetadataRoute.Sitemap = [];
  try {
    newsPages = (await getNews()).map((n) => ({
      url: abs(`/blog/${n.slug}`),
      lastModified: new Date(n.time),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }));
  } catch {
    // fall through
  }

  return [...staticPages, ...listings, ...auctions, ...newsPages];
}
