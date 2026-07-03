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
};

export default nextConfig;
