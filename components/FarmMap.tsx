"use client";

// Reusable MapLibre GL map. MapLibre needs `window`, so the library is imported
// dynamically inside useEffect – it never runs during SSR / the build.
//
// Modes:
//   - "polygon": click to add vertices, finish to close the ring; emits
//                { boundary, centroid, areaHectares } via onPolygon.
//   - "point":   click to drop one marker; emits { lat, lng } via onPoint.
//   - readOnly:  no drawing; just show the passed boundary / point.

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { useLocale, useT } from "@/components/LocaleProvider";
import {
  ringAreaHectares,
  ringCentroid,
  ringToPolygon,
  polygonOuterRing,
  type LngLat,
} from "@/lib/geo";
import type { GeoJSONPolygon } from "@/lib/api-types";
import { reverseGeocode } from "@/lib/geocode";
import { Icon } from "@/components/ui";

// Minimal structural typings for the dynamically-imported maplibre module –
// avoids a hard top-level dependency that could leak into the server bundle.
type MlMap = {
  on: (ev: string, cb: (e: unknown) => void) => void;
  once: (ev: string, cb: () => void) => void;
  remove: () => void;
  addSource: (id: string, src: unknown) => void;
  getSource: (id: string) => { setData: (d: unknown) => void } | undefined;
  addLayer: (layer: unknown) => void;
  getCanvas: () => HTMLCanvasElement;
  fitBounds: (bounds: unknown, opts?: unknown) => void;
  flyTo: (opts: unknown) => void;
};
type MlMarker = {
  setLngLat: (ll: [number, number]) => MlMarker;
  addTo: (m: unknown) => MlMarker;
  remove: () => void;
  getLngLat: () => { lng: number; lat: number };
  on: (ev: string, cb: () => void) => void;
};

export interface PolygonResult {
  boundary: GeoJSONPolygon;
  centroid: LngLat; // [lng, lat]
  areaHectares: number;
}

const FALLBACK_CENTER: [number, number] = [49.8671, 40.4093]; // Baku, AZ (lng, lat)

/** The pin: a green drop with a white dot, the same as the app's (its tip on the spot). */
function pinElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.style.cssText = "width:30px;height:40px;cursor:pointer;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));";
  el.innerHTML =
    '<svg viewBox="0 0 30 40" width="30" height="40" aria-hidden="true"><path d="M15 0C6.7 0 0 6.6 0 14.8 0 25.9 15 40 15 40s15-14.1 15-25.2C30 6.6 23.3 0 15 0z" fill="#2d4a1e"/><circle cx="15" cy="14.5" r="5.5" fill="#fff"/></svg>';
  return el;
}

export function buildStyle(): unknown {
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
  if (key) {
    // MapTiler satellite/hybrid – best for tracing fields.
    return `https://api.maptiler.com/maps/hybrid/style.json?key=${key}`;
  }
  // Keyless fallback: raw OpenStreetMap raster tiles (attribution required).
  return {
    version: 8,
    sources: {
      osm: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© OpenStreetMap contributors",
      },
    },
    layers: [{ id: "osm", type: "raster", source: "osm" }],
  };
}

export function FarmMap({
  mode = "polygon",
  readOnly = false,
  height = 320,
  initialBoundary = null,
  initialPoint = null,
  center,
  zoom = 13,
  onPolygon,
  onPoint,
  onPlaceName,
  locate = false,
}: {
  mode?: "polygon" | "point";
  readOnly?: boolean;
  height?: number;
  initialBoundary?: GeoJSONPolygon | null;
  initialPoint?: { lat: number; lng: number } | null;
  center?: { lat: number; lng: number } | null;
  zoom?: number;
  onPolygon?: (result: PolygonResult | null) => void;
  onPoint?: (point: { lat: number; lng: number }) => void;
  /** The name of the search result the user picked (an order's place name). */
  onPlaceName?: (name: string) => void;
  /** A "Yerimi tap" button: flies to the device's position (and pins it in point mode). */
  locate?: boolean;
}) {
  const t = useT();
  const { locale } = useLocale();
  // Initial ring derived once from the prop (don't read refs during render).
  const initialRing = useState(() => polygonOuterRing(initialBoundary))[0];
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const mlRef = useRef<typeof import("maplibre-gl") | null>(null);
  // Vertices ([lng,lat]) of the polygon being drawn.
  const ptsRef = useRef<LngLat[]>(initialRing);
  const vertexMarkersRef = useRef<MlMarker[]>([]);
  const pointMarkerRef = useRef<MlMarker | null>(null);
  const closedRef = useRef<boolean>(!!initialBoundary);
  const [ready, setReady] = useState(false);
  const [vertexCount, setVertexCount] = useState(initialRing.length);
  const [closed, setClosed] = useState(!!initialBoundary);
  const [area, setArea] = useState<number>(
    initialRing.length >= 3 ? ringAreaHectares(initialRing) : 0,
  );
  // Place search (Nominatim). Present on every non-read-only map.
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ name: string; lat: number; lon: number }[]>([]);

  // Keep stable refs to callbacks so the effect doesn't re-init the map.
  const onPolygonRef = useRef(onPolygon);
  const onPointRef = useRef(onPoint);
  useEffect(() => {
    onPolygonRef.current = onPolygon;
    onPointRef.current = onPoint;
  });

  function emitPolygon() {
    const pts = ptsRef.current;
    if (pts.length < 3 || !closedRef.current) {
      onPolygonRef.current?.(null);
      return;
    }
    const areaHa = ringAreaHectares(pts);
    setArea(areaHa);
    onPolygonRef.current?.({
      boundary: ringToPolygon(pts),
      centroid: ringCentroid(pts),
      areaHectares: areaHa,
    });
  }

  // Redraw the line/fill GeoJSON source from the current vertices.
  function refreshShape() {
    const map = mapRef.current;
    if (!map) return;
    const pts = ptsRef.current;
    const lineCoords = closedRef.current && pts.length >= 3 ? [...pts, pts[0]] : pts;
    const lineSrc = map.getSource("draw-line");
    if (lineSrc) {
      lineSrc.setData({
        type: "Feature",
        geometry: { type: "LineString", coordinates: lineCoords },
        properties: {},
      });
    }
    const fillSrc = map.getSource("draw-fill");
    if (fillSrc) {
      fillSrc.setData({
        type: "Feature",
        geometry:
          closedRef.current && pts.length >= 3
            ? { type: "Polygon", coordinates: [[...pts, pts[0]]] }
            : { type: "Polygon", coordinates: [[]] },
        properties: {},
      });
    }
    setVertexCount(pts.length);
  }

  function makeVertexMarker(ll: LngLat, index: number) {
    const ml = mlRef.current!;
    const map = mapRef.current!;
    const el = document.createElement("div");
    el.style.cssText =
      "width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid #2d4a1e;box-shadow:0 1px 3px rgba(0,0,0,.4);cursor:move;";
    const marker = new ml.Marker({ element: el, draggable: true })
      .setLngLat(ll)
      .addTo(map as never) as unknown as MlMarker;
    marker.on("drag", () => {
      const { lng, lat } = marker.getLngLat();
      ptsRef.current[index] = [lng, lat];
      refreshShape();
    });
    marker.on("dragend", () => {
      if (closedRef.current) emitPolygon();
    });
    return marker;
  }

  function rebuildVertexMarkers() {
    for (const m of vertexMarkersRef.current) m.remove();
    vertexMarkersRef.current = ptsRef.current.map((ll, i) => makeVertexMarker(ll, i));
  }

  function clearPolygon() {
    ptsRef.current = [];
    closedRef.current = false;
    setClosed(false);
    setArea(0);
    rebuildVertexMarkers();
    refreshShape();
    onPolygonRef.current?.(null);
  }

  function undoVertex() {
    if (closedRef.current) {
      closedRef.current = false;
      setClosed(false);
      refreshShape();
      onPolygonRef.current?.(null);
      return;
    }
    ptsRef.current = ptsRef.current.slice(0, -1);
    rebuildVertexMarkers();
    refreshShape();
  }

  function finishPolygon() {
    if (ptsRef.current.length < 3) return;
    closedRef.current = true;
    setClosed(true);
    refreshShape();
    emitPolygon();
  }

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      // Dynamic import – keeps the maplibre JS out of the SSR render path; it
      // only loads in the browser after this client component mounts.
      const ml = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      mlRef.current = ml;

      const startCenter: [number, number] = center
        ? [center.lng, center.lat]
        : initialPoint
          ? [initialPoint.lng, initialPoint.lat]
          : ptsRef.current[0] ?? FALLBACK_CENTER;

      const map = new ml.Map({
        container: containerRef.current,
        style: buildStyle() as never,
        center: startCenter,
        zoom,
        attributionControl: { compact: true },
      }) as unknown as MlMap;
      mapRef.current = map;
      // Zoom buttons, as in the app: top right, or bottom right where the search box takes the top.
      (map as unknown as { addControl: (c: unknown, pos: string) => void }).addControl(
        new ml.NavigationControl({ showCompass: false }),
        readOnly ? "top-right" : "bottom-right",
      );

      map.once("load", () => {
        if (cancelled) return;
        // Drawing layers (used in polygon mode; harmless otherwise).
        map.addSource("draw-fill", {
          type: "geojson",
          data: { type: "Feature", geometry: { type: "Polygon", coordinates: [[]] }, properties: {} },
        });
        map.addLayer({
          id: "draw-fill",
          type: "fill",
          source: "draw-fill",
          paint: { "fill-color": "#2d4a1e", "fill-opacity": 0.25 },
        });
        map.addSource("draw-line", {
          type: "geojson",
          data: { type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} },
        });
        map.addLayer({
          id: "draw-line",
          type: "line",
          source: "draw-line",
          paint: { "line-color": "#2d4a1e", "line-width": 3 },
        });

        // Seed from initial boundary (read-only display or editing existing farm).
        if (ptsRef.current.length >= 3) {
          if (mode === "polygon" && !readOnly) rebuildVertexMarkers();
          refreshShape();
          // Fit the map to the boundary.
          const lngs = ptsRef.current.map((p) => p[0]);
          const lats = ptsRef.current.map((p) => p[1]);
          map.fitBounds(
            [
              [Math.min(...lngs), Math.min(...lats)],
              [Math.max(...lngs), Math.max(...lats)],
            ],
            { padding: 40, duration: 0 },
          );
          // Seed the parent with the existing polygon so editing without
          // redrawing preserves the boundary (instead of clearing it on save).
          if (mode === "polygon" && !readOnly) emitPolygon();
        }

        // Seed initial point marker (point mode display).
        if (initialPoint) {
          const el = pinElement();
          pointMarkerRef.current = new ml.Marker({
            element: el,
            anchor: "bottom",
            draggable: mode === "point" && !readOnly,
          })
            .setLngLat([initialPoint.lng, initialPoint.lat])
            .addTo(map as never) as unknown as MlMarker;
        }

        setReady(true);
      });

      if (!readOnly) {
        map.on("click", (e: unknown) => {
          const ev = e as { lngLat: { lng: number; lat: number } };
          const lngLat: LngLat = [ev.lngLat.lng, ev.lngLat.lat];
          if (mode === "polygon") {
            if (closedRef.current) return; // finished – clear to redraw
            ptsRef.current = [...ptsRef.current, lngLat];
            const idx = ptsRef.current.length - 1;
            vertexMarkersRef.current.push(makeVertexMarker(lngLat, idx));
            refreshShape();
          } else {
            // point mode – single marker
            if (pointMarkerRef.current) pointMarkerRef.current.remove();
            const el = pinElement();
            const m = new ml.Marker({ element: el, anchor: "bottom", draggable: true })
              .setLngLat([lngLat[0], lngLat[1]])
              .addTo(map as never) as unknown as MlMarker;
            m.on("dragend", () => {
              const { lng, lat } = m.getLngLat();
              onPointRef.current?.({ lat, lng });
            });
            pointMarkerRef.current = m;
            onPointRef.current?.({ lat: lngLat[1], lng: lngLat[0] });
          }
        });
      }

      cleanup = () => {
        for (const mk of vertexMarkersRef.current) mk.remove();
        vertexMarkersRef.current = [];
        if (pointMarkerRef.current) pointMarkerRef.current.remove();
        map.remove();
        mapRef.current = null;
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
    // Re-init only when the structural inputs change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, readOnly]);

  // Read-only display maps must follow their inputs: when the parent shows a
  // different farm (new boundary / point / center), recenter and redraw without
  // remounting the map. (Fixes the map "sticking" on the first selected farm.)
  const lastInputKeyRef = useRef<string>("");
  useEffect(() => {
    if (!ready || !readOnly) return;
    const map = mapRef.current;
    const ml = mlRef.current;
    if (!map || !ml) return;

    const key = JSON.stringify([initialBoundary, initialPoint, center]);
    if (key === lastInputKeyRef.current) return;
    lastInputKeyRef.current = key;

    // Refresh the polygon shape from the new boundary (if any).
    const ring = polygonOuterRing(initialBoundary);
    ptsRef.current = ring;
    closedRef.current = ring.length >= 3;
    refreshShape();

    // Replace the point marker.
    if (pointMarkerRef.current) {
      pointMarkerRef.current.remove();
      pointMarkerRef.current = null;
    }
    if (!initialBoundary && initialPoint) {
      const el = pinElement();
      pointMarkerRef.current = new ml.Marker({ element: el, anchor: "bottom", draggable: false })
        .setLngLat([initialPoint.lng, initialPoint.lat])
        .addTo(map as never) as unknown as MlMarker;
    }

    // Recenter: fit the boundary, else fly to the point/center.
    if (ring.length >= 3) {
      const lngs = ring.map((p) => p[0]);
      const lats = ring.map((p) => p[1]);
      map.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: 40, duration: 0 },
      );
    } else {
      const c = center ?? initialPoint;
      if (c) map.flyTo({ center: [c.lng, c.lat], zoom, duration: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, readOnly, initialBoundary, initialPoint, center]);

  // Drop the point marker at a coordinate (used by search in point mode).
  function placePointAt(lng: number, lat: number) {
    const map = mapRef.current;
    const ml = mlRef.current;
    if (!map || !ml) return;
    if (pointMarkerRef.current) pointMarkerRef.current.remove();
    const el = pinElement();
    const m = new ml.Marker({ element: el, anchor: "bottom", draggable: true })
      .setLngLat([lng, lat])
      .addTo(map as never) as unknown as MlMarker;
    m.on("dragend", () => {
      const p = m.getLngLat();
      onPointRef.current?.({ lat: p.lat, lng: p.lng });
    });
    pointMarkerRef.current = m;
    onPointRef.current?.({ lat, lng });
  }

  // Debounced place search (Nominatim): fetch matches as the user types.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=${locale}&q=${encodeURIComponent(q)}`;
        const res = await fetch(url, { headers: { Accept: "application/json" }, signal: ctrl.signal });
        if (!res.ok) return;
        const list = (await res.json()) as { display_name: string; lat: string; lon: string }[];
        setResults(
          list.slice(0, 6).map((i) => ({ name: i.display_name, lat: parseFloat(i.lat), lon: parseFloat(i.lon) })),
        );
      } catch {
        /* ignore aborts / network errors */
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, locale]);

  function selectResult(r: { name: string; lat: number; lon: number }) {
    mapRef.current?.flyTo({ center: [r.lon, r.lat], zoom: 14, duration: 800 });
    if (mode === "point" && !readOnly) placePointAt(r.lon, r.lat);
    setResults([]);
    setQuery(r.name.split(",")[0]);
    onPlaceName?.(r.name);
  }

  const [locating, setLocating] = useState(false);
  const [geoDenied, setGeoDenied] = useState(false);
  function locateMe() {
    if (typeof navigator === "undefined" || !navigator.geolocation) return setGeoDenied(true);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setLocating(false);
        setGeoDenied(false);
        mapRef.current?.flyTo({ center: [lng, lat], zoom: 15, duration: 800 });
        if (mode === "point") {
          placePointAt(lng, lat);
          if (onPlaceName) void reverseGeocode({ lat, lng }, locale).then((r) => r.address && onPlaceName(r.address));
        }
      },
      () => {
        setLocating(false);
        setGeoDenied(true);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  }

  const showDrawTools = mode === "polygon" && !readOnly;

  return (
    <div className="space-y-2">
      <div className="relative">
        <div
          ref={containerRef}
          className="w-full overflow-hidden rounded-xl border border-[var(--border)]"
          style={{ height }}
        />
        {!readOnly && (
          <div className="absolute top-3 left-3 right-3 z-10">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.map.search}
              className="input shadow-md"
            />
            {results.length > 0 && (
              <div className="mt-1.5 max-h-48 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-lg">
                {results.map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => selectResult(r)}
                    className="block w-full border-b border-[var(--border-soft)] px-3 py-2 text-left text-sm last:border-0 hover:bg-[var(--border-soft)]"
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {locate && !readOnly && (
          <button
            type="button"
            onClick={locateMe}
            disabled={!ready || locating}
            className="absolute bottom-3 left-3 z-10 inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--card)] px-3.5 text-sm font-semibold text-[var(--foreground)] shadow-md disabled:opacity-60"
          >
            <Icon name="navigate" size={16} />
            {t.cityPicker.useLocation}
          </button>
        )}
      </div>
      {geoDenied && locate && <p className="text-xs text-[var(--danger)]">{t.map.locationDenied}</p>}
      {showDrawTools && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--muted)]">
            {closed
              ? `${t.map.areaLabel}: ${area.toFixed(2)} ${t.common.hectares}`
              : `${t.map.drawHint} · ${vertexCount} ${t.map.points}`}
          </span>
          <div className="flex-1" />
          <button
            type="button"
            onClick={undoVertex}
            disabled={!ready || (vertexCount === 0 && !closed)}
            className="btn btn-outline btn-sm disabled:opacity-50"
          >
            {t.map.undo}
          </button>
          {!closed ? (
            <button
              type="button"
              onClick={finishPolygon}
              disabled={!ready || vertexCount < 3}
              className="btn btn-primary btn-sm disabled:opacity-50"
            >
              {t.map.finish}
            </button>
          ) : (
            <button type="button" onClick={clearPolygon} className="btn btn-outline btn-sm">
              {t.map.clear}
            </button>
          )}
        </div>
      )}
      {mode === "point" && !readOnly && (
        <p className="text-xs text-[var(--muted)]">{t.map.pointHint}</p>
      )}
    </div>
  );
}

export default FarmMap;
