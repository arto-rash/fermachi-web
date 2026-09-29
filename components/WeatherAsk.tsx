"use client";

/**
 * Offers to use the device's location when the account knows of no land.
 *
 * The browser prompt is only raised on a tap. Asking on page load is both rude
 * and counterproductive: Safari requires a user gesture, and Chrome holds the
 * request against a site that fires one unprompted.
 *
 * The answer is remembered in this browser so a farmer without a farm is asked
 * once rather than on every visit. It is not written to their profile: a
 * location they gave for a forecast is not the same as one they chose to store.
 */

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui";
import { useT } from "@/components/LocaleProvider";
import { weatherAtAction } from "@/app/weather/actions";
import type { Weather } from "@/lib/api-types";
import { WeatherStripView } from "@/components/WeatherStripView";

const STORE_KEY = "hf_weather_at";

/**
 * localStorage as an external store.
 *
 * This component is server-rendered before it hydrates, so the value cannot be
 * read in a state initialiser, and reading it in an effect would mean setting
 * state from an effect body. useSyncExternalStore is the shape React provides
 * for exactly this: null on the server, the stored value on the client.
 */
const subscribe = () => () => {};
const clientSnapshot = () => {
  try {
    return window.localStorage.getItem(STORE_KEY);
  } catch {
    return null;
  }
};
const serverSnapshot = () => null;

function parse(raw: string | null): { lat: number; lng: number } | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return Number.isFinite(v?.lat) && Number.isFinite(v?.lng) ? v : null;
  } catch {
    return null;
  }
}

export function WeatherAsk() {
  const t = useT();
  const [weather, setWeather] = useState<Weather | null>(null);
  const [asking, setAsking] = useState(false);
  const [denied, setDenied] = useState(false);

  const raw = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const remembered = useMemo(() => parse(raw), [raw]);

  // A location already given in this browser needs no second prompt; the fetch
  // is the only thing left to do, and it settles asynchronously.
  useEffect(() => {
    if (!remembered) return;
    let live = true;
    weatherAtAction(remembered.lat, remembered.lng).then((w) => {
      if (live) setWeather(w);
    });

    return () => {
      live = false;
    };
  }, [remembered]);

  function ask() {
    if (!navigator.geolocation) {
      setDenied(true);
      return;
    }
    setAsking(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const at = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        try {
          window.localStorage.setItem(STORE_KEY, JSON.stringify(at));
        } catch {
          // A browser that refuses storage just gets asked again next time.
        }
        setWeather(await weatherAtAction(at.lat, at.lng));
        setAsking(false);
      },
      () => {
        setDenied(true);
        setAsking(false);
      },
      { timeout: 10_000, maximumAge: 30 * 60_000 },
    );
  }

  if (weather) return <WeatherStripView weather={weather} />;
  // A browser that already answered shows nothing until its forecast lands,
  // rather than flashing an invitation at someone who has accepted already.
  if (remembered) return null;

  return (
    // @container so the spacing matches its neighbours, which size off the
    // card rather than the window.
    <div className="@container">
      <div className="h-full rounded-3xl border border-[var(--border)] bg-white p-4 sm:p-5 flex items-center gap-3 @md:gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#eaf2e6] text-[var(--primary)]">
          <Icon name="sun" size={24} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-base font-extrabold truncate">{t.weather.askTitle}</span>
          <span className="block text-sm text-[var(--muted)] line-clamp-2">
            {denied ? t.weather.askDenied : t.weather.askBlurb}
          </span>
        </span>
        {denied ? (
          <Link href="/farmer/farms" className="btn btn-outline btn-sm shrink-0">
            {t.nav.myFarms}
          </Link>
        ) : (
          <button type="button" onClick={ask} disabled={asking} className="btn btn-outline btn-sm shrink-0">
            {t.weather.askAction}
          </button>
        )}
      </div>
    </div>
  );
}
