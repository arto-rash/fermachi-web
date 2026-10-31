import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // self-hosted: node server.js (see .github/workflows/deploy.yml)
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
    // Uploads (listing photos, banners, avatars, support screenshots) go
    // through a server action, whose request body Next caps at 1MB by default.
    // A photo off a phone is several times that, so every upload over 1MB was
    // rejected before the action ran and the page fell over with "Səhifə
    // yüklənmədi". Images are shrunk in the browser first (lib/image-resize),
    // so this is the safety net rather than the fix. Kept under Vercel's own
    // 4.5MB serverless request ceiling, which this setting cannot raise.
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  // Old URLs that must keep working (bookmarks, history, sign-in ?next= links,
  // old emails). Evaluated before middleware; the query string carries over.
  async redirects() {
    return [
      // Member pages used to live under /farmer/* (a leftover from separate
      // farmer/owner roles); they now use the app's paths.
      { source: "/farmer/bookings/:path*", destination: "/bookings/:path*", permanent: true },
      { source: "/farmer/book", destination: "/", permanent: true }, // MARKET (disabled): restore → "/book"
      { source: "/farmer/listings/:path*", destination: "/bookings", permanent: true }, // MARKET (disabled): restore → "/listings/:path*"
      { source: "/farmer/farms/:path*", destination: "/farms/:path*", permanent: true },
      { source: "/farmer/equipment/:path*", destination: "/equipment/:path*", permanent: true },
      { source: "/farmer/requests/:path*", destination: "/bookings", permanent: true }, // MARKET (disabled): restore → "/requests/:path*"
      // HƏRRAC (disabled): restore → destination: "/auctions/mine/:path*".
      { source: "/farmer/auctions/:path*", destination: "/", permanent: true },
      { source: "/farmer/:path*", destination: "/", permanent: true },
      // MARKET (disabled): Fermachi is tractor sharing for now. The marketplace
      // pages are parked in app/_market; their URLs land on the tractor side.
      // Not permanent, so browsers don't remember them for when it returns.
      { source: "/marketplace", destination: "/", permanent: false },
      { source: "/marketplace/:path*", destination: "/", permanent: false },
      { source: "/bazar", destination: "/", permanent: false },
      { source: "/discover", destination: "/", permanent: false },
      { source: "/book", destination: "/", permanent: false },
      { source: "/book/:path*", destination: "/", permanent: false },
      { source: "/listings", destination: "/bookings", permanent: false },
      { source: "/listings/:path*", destination: "/bookings", permanent: false },
      { source: "/requests", destination: "/bookings", permanent: false },
      { source: "/requests/:path*", destination: "/bookings", permanent: false },
      { source: "/admin/listings", destination: "/admin", permanent: false },
      { source: "/admin/listings/:path*", destination: "/admin", permanent: false },
      // Older still: the seller area under /owner/*.
      { source: "/owner/fleet/:id", destination: "/equipment", permanent: true },
      { source: "/owner/fleet", destination: "/equipment", permanent: true },
      { source: "/owner/requests", destination: "/bookings", permanent: true },
      { source: "/owner/bookings", destination: "/bookings", permanent: true },
      { source: "/owner/:path*", destination: "/", permanent: true },
      // The marketing site that used to own this domain is gone. Its About page
      // was a Google sitelink and 404s now; the app's front door is the closest
      // honest answer. Permanent, so the old URL stops being crawled.
      { source: "/about", destination: "/", permanent: true },
      // HƏRRAC (disabled): auctions are off; their pages are parked in
      // app/_auctions and app/admin/_auctions. Remove these to bring them back.
      { source: "/auctions", destination: "/", permanent: true },
      { source: "/auctions/:path*", destination: "/", permanent: true },
      { source: "/admin/auctions", destination: "/admin", permanent: true },
      { source: "/admin/auctions/:path*", destination: "/admin", permanent: true },
    ];
  },
};

export default nextConfig;
