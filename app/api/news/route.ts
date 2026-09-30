import { getNews } from "@/lib/news-feed";

// The /blog news feed as JSON, for the mobile app. Same data and slugs as the
// pages (so /blog/<slug> links line up), served from the same 6-hour cache.
export const dynamic = "force-static";
export const revalidate = 21600;

export async function GET() {
  const items = await getNews();
  return Response.json({
    data: items.map((n) => ({
      slug: n.slug,
      title: n.title,
      excerpt: n.excerpt,
      iso: n.iso,
      date: n.date,
      source: n.source,
      source_short: n.sourceShort,
      source_url: n.sourceUrl,
      image: n.image,
      body: n.body,
    })),
  });
}
