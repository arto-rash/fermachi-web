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
import { HomeCard } from "@/components/HomeCard";
import { useT } from "@/components/LocaleProvider";
import { weatherAtAction } from "@/app/weather/actions";
import type { Weather } from "@/lib/api-types";
import { WeatherStripView } from "@/components/WeatherStripView";

/** Same footprint as a HomeCard, pulsing while the forecast loads. */
function HomeCardSkeleton() {
  return (
    <span aria-hidden className="flex h-full min-h-[78px] items-center gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
      <span className="h-11 w-11 shrink-0 animate-pulse rounded-[14px] bg-[var(--border-soft)]" />
      <span className="flex-1 space-y-2">
        <span className="block h-4 w-2/5 animate-pulse rounded bg-[var(--border-soft)]" />
        <span className="block h-3 w-3/4 animate-pulse rounded bg-[var(--border-soft)]" />
      </span>
    </span>
  );
}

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
  // The slot never empties, so the row never jumps from three cards to four:
  // a browser that already answered holds it with a placeholder until its
  // forecast lands, and one that refused gets something useful instead.
  // MARKET (disabled): this offered "post a listing"; now the tractor order.
  if (denied) return <HomeCard href="/tractor/new" icon="tractor" title={t.simple.callTractor} subtitle={t.simple.howItWorks} />;
  if (remembered) return <HomeCardSkeleton />;

  return (
    <HomeCard
      onClick={asking ? undefined : ask}
      icon="navigate"
      title={t.weather.askTitle}
      subtitle={t.weather.askBlurb}
      lines={2}
    />
  );
}
