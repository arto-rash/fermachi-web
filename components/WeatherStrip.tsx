import Link from "next/link";
import { Chevron, Icon, type IconName } from "@/components/ui";
import { getT } from "@/lib/locale";
import { getWeather } from "@/lib/services";
import { tCondition } from "@/lib/i18n";
import type { WeatherAdviceKey, WeatherCondition } from "@/lib/api-types";

/** The glyph for the sky. */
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
 * Today's weather for the land the member farms.
 *
 * Leads with the line that changes a decision rather than the temperature,
 * which they already have on their phone. Best-effort in every direction: no
 * farm, no coordinates or no provider all mean no card, never an error.
 */
export async function WeatherStrip() {
  const [t, weather] = await Promise.all([getT(), getWeather().catch(() => null)]);
  if (!weather) return null;

  const icon = ADVICE_ICON[weather.advice.key] ?? CONDITION_ICON[weather.condition] ?? "cloud";
  const where = weather.place ?? t.weather.nearYou;

  return (
    // Sized off the card, not the window: the host column is narrow even on a
    // wide screen, the same reason AuctionsStrip measures itself.
    <Link href="/weather" className="block press @container">
      <div className="rounded-3xl border border-[var(--border)] bg-white p-4 sm:p-5 flex items-center gap-3 @md:gap-4">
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
        <Chevron dir="right" size={18} className="shrink-0" />
      </div>
    </Link>
  );
}
