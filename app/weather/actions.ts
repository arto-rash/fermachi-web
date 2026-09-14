"use server";

import { getWeather } from "@/lib/services";
import { requireUser } from "@/lib/session";
import type { Weather } from "@/lib/api-types";

/**
 * The forecast for coordinates the browser offered, after its own permission
 * prompt. Used only when the account knows of no land: the server still puts
 * the farm first, so this cannot move a member's weather off their field.
 */
export async function weatherAtAction(lat: number, lng: number): Promise<Weather | null> {
  try {
    await requireUser();
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    return await getWeather({ lat, lng });
  } catch {
    // Decoration: a failure here means no card, never an error on the page.
    return null;
  }
}
