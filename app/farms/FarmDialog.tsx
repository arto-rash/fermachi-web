"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Fab } from "@/components/Fab";
import { Icon } from "@/components/ui";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useT, useLocale } from "@/components/LocaleProvider";
import { addFarmAction, citiesAction, deleteFarmAction, updateFarmAction } from "./actions";
import { CityPicker } from "@/components/CityPicker";
import { nearestCity, type City } from "@/lib/cities";
import type { PolygonResult } from "@/components/FarmMap";
import type { Farm } from "@/lib/api-types";

// MapLibre is client-only and touches `window`; load it with ssr disabled.
const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[300px] rounded-xl border border-[var(--border)] bg-[var(--border-soft)] animate-pulse" />
  ),
});

const FALLBACK_CENTER = { lat: 40.4093, lng: 49.8671 }; // Baku, AZ

type Pt = { lat: number; lng: number };

/**
 * Reverse-geocode a coordinate to an address via OpenStreetMap Nominatim.
 * Best-effort and non-blocking – callers ignore failures and just store coords.
 * (The region is picked from our own list of places, not geocoded.)
 */
async function reverseGeocode(
  pt: Pt,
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

export function FarmDialog({
  farm,
  compact = false,
  trigger,
}: {
  /** When provided, the dialog edits this farm; otherwise it creates a new one. */
  farm?: Farm;
  /** Render a small outline trigger button (used for per-row edit actions). */
  compact?: boolean;
  /** "icon": a pencil button (the farm card); "fab": the phone's floating +. */
  trigger?: "icon" | "fab";
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const isEdit = !!farm;

  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Drawing the boundary is OPTIONAL: default to a single point – but when
  // editing a farm that already has a drawn boundary, show it (draw mode) so the
  // user sees the field as it was and it isn't lost on save.
  const [drawMode, setDrawMode] = useState(!!farm?.boundary);
  // The chosen point (point mode). Seeded from the farm being edited.
  const [point, setPoint] = useState<Pt | null>(
    farm ? { lat: farm.latitude, lng: farm.longitude } : null,
  );
  const [poly, setPoly] = useState<PolygonResult | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoDenied, setGeoDenied] = useState(false);
  // Re-mount key for the point map so a new current-location recenters it.
  const [mapKey, setMapKey] = useState(0);

  // Reverse-geocoded address, stored in a hidden field (best-effort).
  const address = useRef<string | null>(farm?.address ?? null);
  // The region: one of Azerbaijan's places. The pin picks the nearest; the
  // member can change it. `picked` is their own choice (or the farm's).
  const [cities, setCities] = useState<City[]>([]);
  const [picked, setPicked] = useState<string | null>(farm?.region ?? null);

  useEffect(() => {
    if (!open || cities.length) return;
    let live = true;
    void citiesAction().then((c) => live && setCities(c));
    return () => {
      live = false;
    };
  }, [open, cities.length]);

  function runGeocode(pt: Pt) {
    // The point moved: drop the now-stale address so a wrong one is never
    // submitted while the fresh lookup is in flight (#21), and let the region
    // follow the pin again.
    address.current = null;
    setPicked(null);
    void reverseGeocode(pt, locale).then((r) => {
      if (r.address) address.current = r.address;
    });
  }

  // Ask the browser for the current position and drop the marker there.
  // `fallbackOnFail` is used by the initial auto-locate so a denied prompt still
  // leaves a usable (tappable) default center instead of an empty map.
  function locate(fallbackOnFail: boolean) {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoDenied(true);
      if (fallbackOnFail) setPoint(FALLBACK_CENTER);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPoint(p);
        setMapKey((k) => k + 1);
        setLocating(false);
        setGeoDenied(false);
        void runGeocode(p);
      },
      () => {
        // Denied / unavailable – keep a sensible center so the user can tap.
        setGeoDenied(true);
        setLocating(false);
        if (fallbackOnFail) setPoint(FALLBACK_CENTER);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  }

  // On open (create flow), default the marker to the user's current location.
  // Deferred to a timeout so no setState runs synchronously inside the effect.
  useEffect(() => {
    if (!open || isEdit || point) return;
    const id = setTimeout(() => locate(true), 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function onPointPicked(p: Pt) {
    setPoint(p);
    void runGeocode(p);
  }

  function onPolyChanged(r: PolygonResult | null) {
    setPoly(r);
    if (r) {
      const p = { lat: r.centroid[1], lng: r.centroid[0] };
      setPoint(p);
      void runGeocode(p);
    }
  }

  function close() {
    setOpen(false);
    setError(null);
    setPoly(null);
    setDrawMode(false);
    setGeoDenied(false);
    if (!isEdit) setPoint(null);
  }

  // Effective coordinates to submit: polygon centroid wins, else the point.
  const coords: Pt | null = poly
    ? { lat: poly.centroid[1], lng: poly.centroid[0] }
    : point;
  const region =
    cities.find((c) => c.slug === picked) ?? (coords && cities.length ? nearestCity(cities, coords.lat, coords.lng) : null);

  function onSubmit(formData: FormData) {
    if (!coords) {
      setError(t.farmer.farms.locationRequiredErr);
      return;
    }
    formData.set("latitude", String(coords.lat));
    formData.set("longitude", String(coords.lng));
    if (poly) {
      formData.set("boundary", JSON.stringify(poly.boundary));
      // Prefill size from the computed area unless the user typed one.
      if (!String(formData.get("size_hectares") ?? "").trim()) {
        formData.set("size_hectares", poly.areaHectares.toFixed(2));
      }
    } else {
      formData.set("boundary", "");
    }
    // The region's slug, and the best-effort geocoded address (coords-only is fine).
    if (region) formData.set("region", region.slug);
    if (address.current) formData.set("address", address.current);

    startTransition(async () => {
      const r = isEdit
        ? await updateFarmAction(farm!.id, formData)
        : await addFarmAction(formData);
      if (!r.ok) setError(r.message);
      else {
        close();
        router.refresh();
      }
    });
  }

  function onDelete() {
    if (!farm || !window.confirm(t.farmer.farms.deleteConfirm)) return;
    startTransition(async () => {
      const r = await deleteFarmAction(farm.id);
      if (!r.ok) setError(r.message);
      else {
        close();
        router.refresh();
      }
    });
  }

  const mapCenter = point ?? (farm ? { lat: farm.latitude, lng: farm.longitude } : FALLBACK_CENTER);

  return (
    <>
      {trigger === "icon" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.farmer.farms.edit}
          className="grid h-11 w-11 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--border-soft)]"
        >
          <Icon name="create" size={20} />
        </button>
      ) : trigger === "fab" ? (
        <Fab onClick={() => setOpen(true)} label={t.farmer.farms.add} />
      ) : (
        <button onClick={() => setOpen(true)} className={compact ? "btn btn-outline btn-sm" : "btn btn-primary"}>
          {isEdit ? t.farmer.farms.edit : t.farmer.farms.add}
        </button>
      )}
      {/* Portal: the opener can sit inside the green PageHeader band; render the
          modal at document.body so it never inherits hero-panel styling. */}
      {open && createPortal(
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="font-semibold">
                {isEdit ? t.farmer.farms.editTitle : t.farmer.farms.dialogTitle}
              </h3>
              <button onClick={close} className="btn btn-ghost btn-sm">
                ✕
              </button>
            </div>
            <form action={onSubmit} className="p-5 space-y-3">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
                    {t.request.locationTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => locate(false)}
                    disabled={locating}
                    className="btn btn-outline btn-sm disabled:opacity-50"
                  >
                    {locating ? t.map.locating : t.map.useCurrentLocation}
                  </button>
                </div>
                <div className="mt-1.5">
                  {drawMode ? (
                    <FarmMap
                      key={`poly-${mapKey}`}
                      mode="polygon"
                      height={300}
                      center={mapCenter}
                      initialBoundary={farm?.boundary ?? null}
                      onPolygon={onPolyChanged}
                    />
                  ) : (
                    <FarmMap
                      key={`point-${mapKey}`}
                      mode="point"
                      height={300}
                      center={mapCenter}
                      initialPoint={point}
                      onPoint={onPointPicked}
                    />
                  )}
                </div>
                {geoDenied && (
                  <p className="mt-1.5 text-xs text-[var(--muted)]">{t.map.locationDenied}</p>
                )}
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={drawMode}
                    onChange={(e) => {
                      setDrawMode(e.target.checked);
                      if (!e.target.checked) setPoly(null);
                    }}
                  />
                  <span>{t.map.drawBoundary}</span>
                </label>
                <p className="text-xs text-[var(--muted)]">{t.map.drawBoundaryHint}</p>
              </div>

              <div>
                <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{t.profile.regionLabel}</span>
                <CityPicker
                  cities={cities}
                  value={region ? { slug: region.slug, lat: region.lat, lng: region.lng, exact: false } : null}
                  onChange={(v) => setPicked(v?.slug ?? null)}
                  locate={false}
                  exactNote={false}
                />
              </div>

              <Label
                name="name"
                label={t.farmer.farms.nameLabel}
                placeholder={t.farmer.farms.namePh}
                required
                defaultValue={farm?.name}
              />

              <Label
                name="size_hectares"
                label={t.farmer.farms.sizeLabelOptional}
                type="number"
                step="0.01"
                min={0.01}
                placeholder={t.farmer.farms.sizePh}
                defaultValue={
                  poly
                    ? poly.areaHectares.toFixed(2)
                    : farm?.size_hectares != null
                      ? String(farm.size_hectares)
                      : undefined
                }
                key={`ha-${poly ? poly.areaHectares.toFixed(2) : farm?.size_hectares ?? "x"}`}
              />

              <div className="grid grid-cols-2 gap-3">
                <Label
                  name="primary_crop"
                  label={t.farmer.farms.primaryCrop}
                  placeholder={t.farmer.farms.cropPh}
                  defaultValue={farm?.primary_crop ?? undefined}
                />
                <Label
                  name="soil_type"
                  label={t.farmer.farms.soilLabel}
                  placeholder={t.farmer.farms.soilPh}
                  defaultValue={farm?.soil_type ?? undefined}
                />
              </div>

              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
                  {t.common.notes}
                </span>
                <textarea
                  name="notes"
                  className="input mt-1.5 min-h-[60px]"
                  placeholder={t.common.optional}
                  defaultValue={farm?.notes ?? undefined}
                />
              </label>

              {error && (
                <div className="p-3 rounded-lg bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] text-xs text-[var(--red)]">
                  {error}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                {isEdit && (
                  <button
                    type="button"
                    onClick={onDelete}
                    disabled={pending}
                    className="btn btn-danger mr-auto disabled:opacity-50"
                  >
                    {t.common.delete}
                  </button>
                )}
                <button type="button" onClick={close} className="btn btn-outline">
                  {t.common.cancel}
                </button>
                <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-50">
                  {pending
                    ? isEdit
                      ? t.farmer.farms.saving
                      : t.farmer.farms.submitting
                    : isEdit
                      ? t.common.save
                      : t.farmer.farms.add}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

function Label({
  name,
  label,
  ...rest
}: {
  name: string;
  label: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
        {label}
      </span>
      <input name={name} className="input mt-1.5" {...rest} />
    </label>
  );
}
