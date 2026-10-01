"use client";

/**
 * The strip itself, given a forecast.
 *
 * Split out so the server component and the client one that asks for the
 * device's location render exactly the same card, rather than two that drift.
 */

import { HomeCard } from "@/components/HomeCard";
import { type IconName } from "@/components/ui";
import { useT } from "@/components/LocaleProvider";
import { tCondition } from "@/lib/i18n";
import type { Weather, WeatherAdviceKey, WeatherCondition } from "@/lib/api-types";

// The app's conditionIcon / adviceIcon (features/weather/farm_weather.dart).
const CONDITION_ICON: Record<WeatherCondition, IconName> = {
  clear: "sun",
  partly_cloudy: "partlySunny",
  cloudy: "cloud",
  rain: "rain",
  storm: "storm",
  snow: "snow",
  fog: "cloud",
};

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
    <HomeCard
      href="/weather"
      icon={icon}
      lines={2}
      title={`${Math.round(weather.temperature_c)}° ${tCondition(t, weather.condition)}`}
      subtitle={`${where} · ${weather.advice.message}`}
    />
  );
}
