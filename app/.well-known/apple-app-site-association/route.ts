// iOS universal links: lets fermachi.com URLs open the app. Served only once
// APPLE_TEAM_ID is set (the Apple Developer team that signs the app); until
// then it 404s, so nothing half-configured is ever published.
export const dynamic = "force-dynamic";

const BUNDLE_ID = "com.fermachi.mobile";

export function GET() {
  const team = process.env.APPLE_TEAM_ID?.trim();
  if (!team) return new Response("Not found", { status: 404 });
  return Response.json({
    applinks: {
      details: [
        {
          appIDs: [`${team}.${BUNDLE_ID}`],
          components: [
            // MARKET (disabled): { "/": "/marketplace/*" },
            // HƏRRAC (disabled): { "/": "/auctions" },
            // HƏRRAC (disabled): { "/": "/auctions/*" },
            { "/": "/blog" },
            { "/": "/blog/*" },
          ],
        },
      ],
    },
  });
}
