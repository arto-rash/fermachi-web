"use client";

// Every farm on one read-only map: outlines where they were drawn, a pin on
// each farm. Clicking a pin selects that farm; selecting one (from the list)
// flies the map to it. MapLibre is imported in the browser only, as in FarmMap.

import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { buildStyle } from "@/components/FarmMap";
import { polygonOuterRing, type LngLat } from "@/lib/geo";
import type { Farm } from "@/lib/api-types";

type MlMap = {
  once: (ev: string, cb: () => void) => void;
  remove: () => void;
  addSource: (id: string, src: unknown) => void;
  addLayer: (layer: unknown) => void;
  fitBounds: (bounds: unknown, opts?: unknown) => void;
  resize: () => void;
};
type MlMarker = { getElement: () => HTMLElement; remove: () => void };

const PIN = "width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5);cursor:pointer;";
const pinColor = (on: boolean) => (on ? "#c0392b" : "#1f6b3a");

/** The points that frame a farm: its outline, else its location. */
function farmPoints(f: Farm): LngLat[] {
  const ring = polygonOuterRing(f.boundary);
  return ring.length >= 3 ? ring : [[Number(f.longitude), Number(f.latitude)]];
}

function bounds(points: LngLat[]): [[number, number], [number, number]] {
  const lngs = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

export function FarmsMap({
  farms,
  selectedId,
  onSelect,
  className = "",
}: {
  farms: Farm[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markersRef = useRef<Map<number, MlMarker>>(new Map());
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  // Frame a set of points; a lone point (a farm with no outline) gets a
  // field-level zoom instead of the maximum.
  function frame(points: LngLat[], animate: boolean) {
    const map = mapRef.current;
    if (!map || points.length === 0) return;
    const [[w, s], [e, n]] = bounds(points);
    const pad = 0.012;
    map.fitBounds(
      [
        [w - (e - w < pad ? pad : 0), s - (n - s < pad ? pad : 0)],
        [e + (e - w < pad ? pad : 0), n + (n - s < pad ? pad : 0)],
      ],
      { padding: 60, duration: animate ? 700 : 0, maxZoom: 15 },
    );
  }

  useEffect(() => {
    let cancelled = false;
    const markers = markersRef.current;
    (async () => {
      const ml = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      const map = new ml.Map({
        container: containerRef.current,
        style: buildStyle() as never,
        center: [Number(farms[0]?.longitude ?? 49.8671), Number(farms[0]?.latitude ?? 40.4093)],
        zoom: 12,
        attributionControl: { compact: true },
      }) as unknown as MlMap;
      mapRef.current = map;

      map.once("load", () => {
        if (cancelled) return;
        map.addSource("farms", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: farms.filter((f) => f.boundary).map((f) => ({ type: "Feature", geometry: f.boundary, properties: { id: f.id } })),
          },
        });
        map.addLayer({ id: "farms-fill", type: "fill", source: "farms", paint: { "fill-color": "#1f6b3a", "fill-opacity": 0.25 } });
        map.addLayer({ id: "farms-line", type: "line", source: "farms", paint: { "line-color": "#1f6b3a", "line-width": 3 } });

        for (const f of farms) {
          const el = document.createElement("button");
          el.type = "button";
          el.setAttribute("aria-label", f.name);
          el.style.cssText = PIN + `background:${pinColor(false)};`;
          el.addEventListener("click", () => onSelectRef.current(f.id));
          const m = new ml.Marker({ element: el })
            .setLngLat([Number(f.longitude), Number(f.latitude)])
            .addTo(map as never) as unknown as MlMarker;
          markers.set(f.id, m);
        }
        frame(farms.flatMap(farmPoints), false);
      });
    })();
    return () => {
      cancelled = true;
      markers.forEach((m) => m.remove());
      markers.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // The farm list is fixed for the page's life (a change reloads the route).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fly to the chosen farm and colour its pin.
  useEffect(() => {
    markersRef.current.forEach((m, id) => {
      m.getElement().style.background = pinColor(id === selectedId);
    });
    const f = farms.find((x) => x.id === selectedId);
    if (f) frame(farmPoints(f), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return <div ref={containerRef} className={`overflow-hidden rounded-[20px] border border-[var(--border)] ${className}`} />;
}
