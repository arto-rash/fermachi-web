import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, Empty, Icon, type IconName } from "@/components/ui";
import { getLocale, getT } from "@/lib/locale";
import { getWeather } from "@/lib/services";
import { tCondition } from "@/lib/i18n";
import { INTL_TAG } from "@/lib/i18n";
import type { WeatherCondition } from "@/lib/api-types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hava",
  // The forecast is personal to the member's land; there is nothing to index.
  robots: { index: false, follow: false },
};

const CONDITION_ICON: Record<WeatherCondition, IconName> = {
  clear: "sun",
  partly_cloudy: "partlySunny",
  cloudy: "cloud",
  rain: "rain",
  storm: "storm",
  snow: "snow",
  fog: "cloud",
};

export default async function WeatherPage() {
  const [t, locale, weather] = await Promise.all([
    getT(),
    getLocale(),
    getWeather().catch(() => null),
  ]);

  if (!weather) {
    return (
      <div>
        <PageHeader title={t.weather.title} />
        <Empty
            icon="cloud"
            title={t.weather.unavailable}
            hint={t.weather.noLocation}
            action={
              <Link href="/farms" className="btn btn-primary">
                {t.nav.myFarms}
              </Link>
            }
          />
      </div>
    );
  }

  const dayName = (iso: string, i: number) => {
    if (i === 0) return t.weather.today;
    if (i === 1) return t.weather.tomorrow;
    return new Date(iso).toLocaleDateString(INTL_TAG[locale], { weekday: "short" });
  };

  return (
    <div className="space-y-3">
      <PageHeader title={t.weather.title} />
      <p className="text-[13px] text-[var(--muted)]">{weather.place ? t.weather.forFarm(weather.place) : t.weather.nearYou}</p>

      {/* Phone: one column. Laptop: today and the advice on the left, the
          days ahead on the right, tops aligned. */}
      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
        <div className="space-y-3">
          {/* The advice first, because it is the reason to open this page. */}
          <Card className="flex items-center gap-3 p-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-[var(--primary-soft)] text-[var(--primary)]">
              <Icon name={CONDITION_ICON[weather.condition] ?? "cloud"} size={28} />
            </span>
            <div className="min-w-0">
              <div className="text-[28px] font-extrabold leading-tight">{Math.round(weather.temperature_c)}°</div>
              <div className="text-[13px] text-[var(--muted)]">
                {tCondition(t, weather.condition)} · {t.weather.feelsLike(weather.feels_like_c)}
              </div>
            </div>
          </Card>

          <Card className="flex items-center gap-2 p-4">
            <Icon name="info" size={18} className="shrink-0 text-[var(--primary)]" />
            <span className="text-[15px] font-bold">{weather.advice.message}</span>
          </Card>

          <Card className="flex flex-wrap gap-x-4 gap-y-2 p-4 text-[13px] text-[var(--muted)]">
            <span>{t.weather.wind(weather.wind_kmh)}</span>
            <span>{t.weather.humidity(weather.humidity)}</span>
            {weather.days[0] && <span>{t.weather.nightLow(weather.days[0].min_c)}</span>}
          </Card>
        </div>

        {weather.days.length > 0 && (
          <Card className="overflow-hidden">
            <div className="px-4 pb-2 pt-4 text-[13px] font-bold">{t.weather.outlook}</div>
            <div className="divide-y divide-[var(--border-soft)] border-t border-[var(--border-soft)]">
              {weather.days.map((d, i) => (
                <div key={d.date} className="flex items-center gap-3 px-4 py-2">
                  <span className="w-[72px] shrink-0 text-[13px] font-bold">{dayName(d.date, i)}</span>
                  <Icon
                    name={CONDITION_ICON[d.condition] ?? "cloud"}
                    size={18}
                    className="shrink-0 text-[var(--primary)]"
                  />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--muted)]">
                    {d.rain_chance > 0 ? t.weather.rainChance(d.rain_chance) : tCondition(t, d.condition)}
                  </span>
                  <span className="shrink-0 text-[13px] tabular-nums">
                    <span className="font-bold">{Math.round(d.max_c)}°</span>
                    <span className="ml-3 text-[var(--muted)]">{Math.round(d.min_c)}°</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Their free tier is free on condition we say where it came from. */}
      <p className="text-xs text-[var(--muted-soft)]">{t.weather.attribution}</p>
    </div>
  );
}
