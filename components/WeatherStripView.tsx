"use client";

/**
 * The strip itself, given a forecast.
 *
 * Split out so the server component and the client one that asks for the
 * device's location render exactly the same card, rather than two that drift.
 */

import Link from "next/link";
import { Chevron, Icon, type IconName } from "@/components/ui";
import { useT } from "@/components/LocaleProvider";
import { tCondition } from "@/lib/i18n";
import type { Weather, WeatherAdviceKey, WeatherCondition } from "@/lib/api-types";

const CONDITION_ICON: Record<WeatherCondition, IconName> = {
  clear: "sun",
  partly_cloudy: "cloud",
  cloudy: "cloud",
  rain: "rain",
  storm: "rain",
  snow: "snow",
  fog: "cloud",
};

/**
 * When the advice is the point, the icon should say so. A windy warning drawn
 * with a sun is the card contradicting its own sentence.
 */
const ADVICE_ICON: Partial<Record<WeatherAdviceKey, IconName>> = {
  frost: "snow",
  rain: "rain",
  wind: "wind",
  heat: "sun",
};

/**
 * The dictionary is read here rather than passed in: it holds template
 * functions, and functions cannot cross the server/client boundary.
 */
export function WeatherStripView({ weather }: { weather: Weather }) {
  const t = useT();
  const icon = ADVICE_ICON[weather.advice.key] ?? CONDITION_ICON[weather.condition] ?? "cloud";
  const where = weather.place ?? t.weather.nearYou;

  return (
    // Sized off the card, not the window: the host column is narrow even on a
    // wide screen, the same reason AuctionsStrip measures itself.
    <Link href="/weather" className="block press @container">
      <div className="h-full rounded-3xl border border-[var(--border)] bg-white p-4 sm:p-5 flex items-center gap-3 @md:gap-4">
        <span className="flex h-11 w-11 @md:h-12 @md:w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eaf2e6] text-[var(--primary)]">
          <Icon name={icon} size={24} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-base @md:text-lg font-extrabold truncate">
            {weather.temperature_c}° {tCondition(t, weather.condition)}
          </span>
          <span className="block text-sm text-[var(--muted)] line-clamp-2">
            {where} · {weather.advice.message}
          </span>
        </span>
        {/* Same pair as AuctionsStrip: a button once the card is wide enough,
            the chevron below that. Otherwise the two strips sat one above the
            other with their controls on different lines. */}
        {/* `.btn` is unlayered CSS and would beat `hidden`, so the wrapper toggles. */}
        <span className="hidden @md:inline-flex shrink-0">
          <span className="btn btn-outline btn-sm">{t.weather.seeForecast}</span>
        </span>
        <Chevron dir="right" size={18} className="@md:hidden shrink-0" />
      </div>
    </Link>
  );
}
