/**
 * Reverse-geocode a coordinate to an address via OpenStreetMap Nominatim.
 * Best-effort and non-blocking – callers ignore failures and just store coords.
 * (The region is picked from our own list of places, not geocoded.)
 */
export async function reverseGeocode(
  pt: { lat: number; lng: number },
  lang: string,
): Promise<{ region: string | null; address: string | null }> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pt.lat}&lon=${pt.lng}&accept-language=${lang}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return { region: null, address: null };
    const j = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string>;
    };
    const a = j.address ?? {};
    const region =
      a.state || a.region || a.county || a.city || a.town || a.village || null;
    const address = j.display_name || null;
    return { region: region ?? null, address: address ?? null };
  } catch {
    return { region: null, address: null };
  }
}
