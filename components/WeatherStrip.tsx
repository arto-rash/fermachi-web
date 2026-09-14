import { getWeather } from "@/lib/services";
import { WeatherAsk } from "@/components/WeatherAsk";
import { WeatherStripView } from "@/components/WeatherStripView";

/**
 * Today's weather for the land the member farms.
 *
 * Leads with the line that changes a decision rather than the temperature,
 * which they already have on their phone. When the account knows of no land at
 * all, it offers to use the device's location instead of showing nothing.
 */
export async function WeatherStrip() {
  const weather = await getWeather().catch(() => null);

  // No farm and no coordinates on the account: ask, rather than stay silent.
  if (!weather) return <WeatherAsk />;

  return <WeatherStripView weather={weather} />;
}
