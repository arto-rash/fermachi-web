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
  partly_cloudy: "cloud",
  cloudy: "cloud",
  rain: "rain",
  storm: "rain",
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
        <Card className="p-4">
          <Empty
            icon="cloud"
            title={t.weather.unavailable}
            hint={t.weather.noLocation}
            action={
              <Link href="/farmer/farms" className="btn btn-primary">
                {t.nav.myFarms}
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const dayName = (iso: string, i: number) => {
    if (i === 0) return t.weather.today;
    if (i === 1) return t.weather.tomorrow;
    return new Date(iso).toLocaleDateString(INTL_TAG[locale], { weekday: "short" });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={t.weather.title}
        subtitle={weather.place ? t.weather.forFarm(weather.place) : t.weather.nearYou}
      />

      {/* The advice first, because it is the reason to open this page. */}
      <Card className="p-5 flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#eaf2e6] text-[var(--primary)]">
          <Icon name={CONDITION_ICON[weather.condition] ?? "cloud"} size={30} />
        </span>
        <div className="min-w-0">
          <div className="text-3xl font-extrabold leading-none">{weather.temperature_c}°</div>
          <div className="mt-1 text-sm text-[var(--muted)]">
            {tCondition(t, weather.condition)} · {t.weather.feelsLike(weather.feels_like_c)}
          </div>
        </div>
      </Card>

      <Card className="p-4 text-sm font-semibold">{weather.advice.message}</Card>

      <Card className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
        <div>
          <div className="text-[var(--muted)] text-xs">{t.weather.wind(weather.wind_kmh)}</div>
        </div>
        <div>
          <div className="text-[var(--muted)] text-xs">{t.weather.humidity(weather.humidity)}</div>
        </div>
        {weather.days[0] && (
          <div>
            <div className="text-[var(--muted)] text-xs">
              {t.weather.nightLow(weather.days[0].min_c)}
            </div>
          </div>
        )}
      </Card>

      {weather.days.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-5 pt-4 pb-2 text-sm font-semibold">{t.weather.outlook}</div>
          <div className="divide-y divide-[var(--border)]">
            {weather.days.map((d, i) => (
              <div key={d.date} className="flex items-center gap-3 px-5 py-3">
                <span className="w-20 shrink-0 text-sm font-semibold">{dayName(d.date, i)}</span>
                <Icon
                  name={CONDITION_ICON[d.condition] ?? "cloud"}
                  size={20}
                  className="shrink-0 text-[var(--primary)]"
                />
                <span className="flex-1 min-w-0 truncate text-sm text-[var(--muted)]">
                  {d.rain_chance > 0 ? t.weather.rainChance(d.rain_chance) : tCondition(t, d.condition)}
                </span>
                <span className="shrink-0 tabular-nums text-sm">
                  <span className="font-semibold">{d.max_c}°</span>{" "}
                  <span className="text-[var(--muted)]">{d.min_c}°</span>
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Their free tier is free on condition we say where it came from. */}
      <p className="px-1 text-[11px] text-[var(--muted)]">{t.weather.attribution}</p>
    </div>
  );
}
