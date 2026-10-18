// FermachiAI in-app links (features F1/F2). The assistant emits Markdown links
// whose URL is a `fermachi:` token (e.g. `fermachi:listing/42`,
// `fermachi:discover?type=rental`); this maps each token to a dashboard route so
// the link navigates inside the app instead of opening a browser tab. Anything
// that isn't a known token returns null and is treated as a normal link.

/** Parse a `fermachi:` link into a dashboard href, or null if it isn't one. */
export function resolveAiLink(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = /^fermachi:\/{0,2}(.+)$/i.exec(url.trim());
  if (!m) return null;

  const [pathPart, queryPart] = m[1].split("?");
  const segs = pathPart.split("/").filter(Boolean);
  // MARKET (disabled): `?type=` filtered Bazar; nothing reads it now.
  void queryParam(queryPart, "type");

  switch (segs[0]) {
    case "tractor":
      // fermachi:tractor/new: order tractor work.
      return "/tractor/new";
    case "weather":
      return "/weather";
    // MARKET (disabled): these opened Bazar, a listing, open requests and
    // "sell". Old chats still hold them, so they land on Əsas.
    case "discover":
    case "listing":
    case "requests":
    case "sell":
      return "/";
    case "orders":
      return "/bookings";
    case "farms":
      return "/farms";
    case "equipment":
      return "/equipment";
    case "support":
      return "/support";
    case "ai":
      return "/ai";
    default:
      return null;
  }
}

function queryParam(query: string | undefined, key: string): string | null {
  if (!query) return null;
  for (const pair of query.split("&")) {
    const [k, v] = pair.split("=");
    if (k === key && v) return decodeURIComponent(v);
  }
  return null;
}
