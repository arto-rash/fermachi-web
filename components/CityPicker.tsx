"use client";

import { useCallback, useMemo, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { SearchSelect, type SearchOption } from "@/components/SearchSelect";
import { Icon } from "@/components/ui";
import { nearestCity, searchCities, type City } from "@/lib/cities";

/** What the picker settled on: the place, and the point to pin. */
export interface CityValue {
  slug: string;
  lat: number;
  lng: number;
  /** True when the point is the device's own fix, not the town centre. */
  exact: boolean;
}

/**
 * Searchable city / district combobox with a "use my location" shortcut.
 * Also the region picker for a member and a farm (their `region` is a slug).
 * `locate={false}` drops the shortcut (a farm has its own map pin);
 * `exactNote={false}` drops the "exact point" note (only the place is kept).
 *
 * Typing matches every locale's name without accents ("gence", "Ganja",
 * "Гянджа" all find Gəncə). Locating picks the nearest place and keeps the
 * exact point, so a rental lands where the machine really is.
 */
export function CityPicker({
  cities,
  value,
  onChange,
  invalid = false,
  locate: showLocate = true,
  exactNote = true,
}: {
  cities: City[];
  value: CityValue | null;
  onChange: (v: CityValue | null) => void;
  invalid?: boolean;
  locate?: boolean;
  exactNote?: boolean;
}) {
  const { locale, t } = useLocale();
  const tc = t.cityPicker;
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const bySlug = useMemo(() => new Map(cities.map((c) => [c.slug, c])), [cities]);
  const options = useMemo<SearchOption[]>(() => cities.map((c) => ({ value: c.slug, label: c.name[locale] })), [cities, locale]);
  // Every locale's name and the slug match, prefix first (searchCities).
  const filter = useCallback(
    (_: SearchOption[], query: string) =>
      searchCities(cities, query).map((c) => ({ value: c.slug, label: c.name[locale] })),
    [cities, locale],
  );

  function pick(slug: string) {
    const c = bySlug.get(slug);
    if (!c) return;
    onChange({ slug: c.slug, lat: c.lat, lng: c.lng, exact: false });
    setNote(null);
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      setNote(tc.locateFailed);
      return;
    }
    setLocating(true);
    setNote(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        const near = nearestCity(cities, latitude, longitude);
        if (!near) {
          setNote(tc.notNear);
          return;
        }
        onChange({ slug: near.slug, lat: latitude, lng: longitude, exact: true });
      },
      () => {
        setLocating(false);
        setNote(tc.locateFailed);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <SearchSelect
          className="flex-1"
          value={value?.slug ?? ""}
          onChange={pick}
          options={options}
          filter={filter}
          placeholder={tc.placeholder}
          emptyText={tc.noMatch}
          invalid={invalid}
          ariaLabel={tc.placeholder}
        />
        {showLocate && (
          <button
            type="button"
            onClick={locate}
            disabled={locating}
            className="btn btn-outline shrink-0 disabled:opacity-60"
            title={tc.useLocation}
            aria-label={tc.useLocation}
          >
            <Icon name="navigate" size={18} />
            <span className="hidden sm:inline">{locating ? tc.locating : tc.useLocation}</span>
          </button>
        )}
      </div>

      {note ? (
        <p className="text-xs text-[var(--red)]">{note}</p>
      ) : exactNote && value?.exact ? (
        <p className="text-xs text-[var(--muted)]">{tc.exactPoint}</p>
      ) : null}
    </div>
  );
}
