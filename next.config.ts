import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Every page here is force-dynamic, and since Next 15 the client router
    // cache for dynamic pages defaults to 0s — so each tab click (even going
    // BACK to a page just visited) was a full server roundtrip. These TTLs
    // make recently visited tabs render instantly from the client cache:
    // - dynamic: plain navigations reuse a page for 30s
    // - static: fully prefetched routes (nav links use prefetch={true}) reuse
    //   for 2 minutes
    // Mutations still show fresh data: server actions call router.refresh().
    staleTimes: {
      dynamic: 30,
      static: 120,
    },
  },
  // The seller area used to live under /owner/*; it's been merged into the one
  // unified member prefix /farmer/*. Redirect old links (bookmarks, notifications
  // sent before the move) so nothing 404s. Evaluated before middleware.
  async redirects() {
    return [
      { source: "/owner/fleet/:id", destination: "/farmer/listings/:id", permanent: false },
      { source: "/owner/fleet", destination: "/farmer/listings", permanent: false },
      { source: "/owner/requests", destination: "/farmer/requests", permanent: false },
      { source: "/owner/bookings", destination: "/farmer/bookings", permanent: false },
      { source: "/owner", destination: "/farmer", permanent: false },
      { source: "/owner/:path*", destination: "/farmer", permanent: false },
      // The marketing site that used to own this domain is gone. Its About page
      // was a Google sitelink and 404s now; the app's front door is the closest
      // honest answer. Permanent, so the old URL stops being crawled.
      { source: "/about", destination: "/marketplace", permanent: true },
    ];
  },
};

export default nextConfig;
