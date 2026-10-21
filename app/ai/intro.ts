import { getWeather, listFarms, pickArray } from "@/lib/services";
import type { User, WeatherCondition } from "@/lib/api-types";

/** What the empty chat greets with: the first name, the first farm, today's advice. */
export type AiIntro = {
  name: string | null;
  /** "Üzv 3 Bağçılığı · fındıq · Şəki", or null without a farm. */
  farmLine: string | null;
  weather: { advice: string; condition: WeatherCondition } | null;
};

/** Best-effort: any part that fails is simply left out of the greeting. */
export async function loadAiIntro(user: User): Promise<AiIntro> {
  const [farmsRes, weather] = await Promise.all([
    listFarms({ per_page: 1 }).catch(() => null),
    getWeather().catch(() => null),
  ]);
  const farm = farmsRes ? pickArray(farmsRes)[0] : undefined;
  const farmLine = farm ? [farm.name, farm.primary_crop, farm.region_label ?? farm.region].filter(Boolean).join(" · ") : null;
  return {
    name: greetingName(user.name),
    farmLine,
    weather: weather?.advice?.message ? { advice: weather.advice.message, condition: weather.condition } : null,
  };
}

/** The whole name when it's short ("Kamal Əliyev", "Üzv 3"), else the first word. */
function greetingName(name: string | null | undefined): string | null {
  const n = name?.trim();
  if (!n) return null;
  return n.length <= 24 ? n : n.split(/\s+/)[0];
}
