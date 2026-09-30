// Android app links: lets fermachi.com URLs open the app. Served only once
// ANDROID_CERT_SHA256 is set (the release signing key's SHA-256 fingerprint,
// comma-separated for more than one); until then it 404s.
export const dynamic = "force-dynamic";

const PACKAGE = "com.fermachi.mobile";

export function GET() {
  const prints = (process.env.ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (prints.length === 0) return new Response("Not found", { status: 404 });
  return Response.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: PACKAGE, sha256_cert_fingerprints: prints },
    },
  ]);
}
