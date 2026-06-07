// Pure geometry helpers — safe to import from both client and server (no "window").
import type { GeoJSONPolygon } from "./api-types";

/** A drawn-map vertex / ring point as [lng, lat]. */
export type LngLat = [number, number];

const EARTH_RADIUS_M = 6_378_137; // WGS84 equatorial radius

/**
 * Spherical polygon area in square metres (signed shoelace on the sphere).
 * `ring` is a list of [lng, lat] points; it may be open or closed.
 */
export function ringAreaSqMeters(ring: LngLat[]): number {
  if (ring.length < 3) return 0;
  const toRad = (d: number) => (d * Math.PI) / 180;
  let total = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [lng1, lat1] = ring[i];
    const [lng2, lat2] = ring[(i + 1) % n];
    total +=
      toRad(lng2 - lng1) * (2 + Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)));
  }
  return Math.abs((total * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
}

/** Polygon area in hectares (1 ha = 10,000 m²). */
export function ringAreaHectares(ring: LngLat[]): number {
  return ringAreaSqMeters(ring) / 10_000;
}

/** Simple planar centroid of a ring as [lng, lat]. Good enough for small fields. */
export function ringCentroid(ring: LngLat[]): LngLat {
  if (ring.length === 0) return [0, 0];
  let sx = 0;
  let sy = 0;
  for (const [lng, lat] of ring) {
    sx += lng;
    sy += lat;
  }
  return [sx / ring.length, sy / ring.length];
}

/** Build a closed GeoJSON Polygon from an open/closed ring of [lng, lat] points. */
export function ringToPolygon(ring: LngLat[]): GeoJSONPolygon {
  const closed = [...ring];
  if (closed.length > 0) {
    const first = closed[0];
    const last = closed[closed.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) closed.push([first[0], first[1]]);
  }
  return { type: "Polygon", coordinates: [closed] };
}

/** Extract the outer ring (open, no duplicated closing point) from a polygon. */
export function polygonOuterRing(poly: GeoJSONPolygon | null | undefined): LngLat[] {
  if (!poly || !poly.coordinates?.[0]) return [];
  const ring = poly.coordinates[0].map(([lng, lat]) => [lng, lat] as LngLat);
  if (ring.length > 1) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) ring.pop();
  }
  return ring;
}
