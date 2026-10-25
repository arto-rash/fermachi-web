"use client";

import dynamic from "next/dynamic";
import { Checkbox } from "@/components/Checkbox";
import { useT } from "@/components/LocaleProvider";
import { Icon, pillClass } from "@/components/ui";
import type { Farm, GeoJSONPolygon } from "@/lib/api-types";
import { trimNum } from "@/lib/tractor";

// MapLibre is client-only.
const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => <div className="h-[260px] w-full animate-pulse rounded-xl bg-[var(--border-soft)]" />,
});

type Pt = { lat: number; lng: number };

/** A place for this order only (not saved as a farm): a pin, maybe a drawn field. */
export type AdHocPlace = { pin: Pt | null; boundary: GeoJSONPolygon | null; draw: boolean; name: string | null };

export const EMPTY_PLACE: AdHocPlace = { pin: null, boundary: null, draw: false, name: null };

// Azerbaijan, whole country in view.
const AZ = { lat: 40.3, lng: 47.7 };

/**
 * "Harada?" on the order screen: a chip per farm plus "+ Yeni yer", and an
 * open map under them. A farm shows read-only, zoomed onto its field or pin;
 * "Yeni yer" is editable: tap or search to pin, or draw the field (its area
 * fills Sahə). `farmId` null means the new place.
 */
export function PlacePicker({
  farms,
  farmId,
  onFarm,
  place,
  onPlace,
  onArea,
}: {
  farms: Farm[];
  farmId: number | null;
  onFarm: (farm: Farm | null) => void;
  place: AdHocPlace;
  onPlace: (place: AdHocPlace) => void;
  /** The drawn field's area, rounded, for Sahə. */
  onArea: (ha: number) => void;
}) {
  const t = useT();
  const k = t.simple;
  const j = t.tractorJob;
  const farm = farms.find((f) => f.id === farmId) ?? null;
  const start = farms[0] ? { lat: farms[0].latitude, lng: farms[0].longitude } : null;

  return (
    <div className="space-y-2.5">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar min-[600px]:mx-0 min-[600px]:px-0" role="tablist" aria-label={k.areaQ}>
        {farms.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={farmId === f.id} onClick={() => onFarm(f)} className={pillClass(farmId === f.id)}>
            {farmId === f.id && <Icon name="check" size={15} />}
            {f.name}
          </button>
        ))}
        <button type="button" role="tab" aria-selected={farmId === null} onClick={() => onFarm(null)} className={pillClass(farmId === null)}>
          <Icon name="plus" size={15} />
          {k.newPlace}
        </button>
      </div>

      {farm ? (
        <>
          <div className="overflow-hidden rounded-[20px]">
            <FarmMap
              key={farm.id}
              readOnly
              mode={farm.boundary ? "polygon" : "point"}
              height={260}
              initialBoundary={farm.boundary}
              initialPoint={farm.boundary ? null : { lat: farm.latitude, lng: farm.longitude }}
              center={{ lat: farm.latitude, lng: farm.longitude }}
              zoom={15}
            />
          </div>
          <p className="flex items-center gap-1 text-[13px] text-[var(--muted)]">
            <Icon name="pin" size={14} />
            {[farm.region_label ?? farm.address, farm.size_hectares != null ? `${trimNum(farm.size_hectares)} ${t.common.hectares}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </>
      ) : (
        <>
          <div className="overflow-hidden rounded-[20px]">
            {/* An editable map ignores later props, so each mode is its own map. */}
            <FarmMap
              key={place.draw ? "draw" : "pin"}
              mode={place.draw ? "polygon" : "point"}
              locate
              height={300}
              initialPoint={place.draw ? null : place.pin}
              initialBoundary={place.draw ? place.boundary : null}
              center={place.pin ?? start ?? AZ}
              zoom={place.pin ? 15 : start ? 12 : 6}
              onPoint={(p) => onPlace({ ...place, pin: p, boundary: null })}
              onPlaceName={(name) => onPlace({ ...place, name: name.slice(0, 250) })}
              onPolygon={(r) => {
                if (!r) return onPlace({ ...place, boundary: null });
                onPlace({ ...place, boundary: r.boundary, pin: { lng: r.centroid[0], lat: r.centroid[1] } });
                if (r.areaHectares > 0) onArea(Math.max(0.5, Math.round(r.areaHectares * 10) / 10));
              }}
            />
          </div>
          <Checkbox checked={place.draw} onChange={(draw) => onPlace({ ...place, draw, boundary: draw ? place.boundary : null })} label={k.drawField} />
          {!place.pin && <p className="text-[13px] text-[var(--muted)]">{j.pickOnMap}</p>}
        </>
      )}
    </div>
  );
}
