"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { createFarm, deleteFarm, listCities, updateFarm } from "@/lib/services";
import type { GeoJSONPolygon } from "@/lib/api-types";

type Result = { ok: true } | { ok: false; message: string };

/** Azerbaijan's places, for the farm's region picker (cached for a day). */
export async function citiesAction() {
  return listCities().catch(() => []);
}

function parseBoundary(raw: string): GeoJSONPolygon | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.type === "Polygon" && Array.isArray(parsed.coordinates)) {
      return parsed as GeoJSONPolygon;
    }
  } catch {
    // Ignore malformed boundary – fall back to lat/lng.
  }
  return null;
}

/** Build a farm body from the form. `size_hectares` and region/address are optional. */
function buildBody(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const num = (k: string) => {
    const v = get(k);
    return v ? Number(v) : NaN;
  };
  const boundary = parseBoundary(get("boundary"));
  const size = num("size_hectares");
  // The map (point or polygon centroid) is the source of truth for location.
  // region/address are best-effort reverse-geocoded on the client; may be empty.
  return {
    name: get("name"),
    address: get("address") || null,
    region: get("region") || null,
    country: get("country") || null,
    latitude: num("latitude"),
    longitude: num("longitude"),
    size_hectares: isFinite(size) ? size : null,
    boundary,
    primary_crop: get("primary_crop") || null,
    soil_type: get("soil_type") || null,
    notes: get("notes") || null,
  };
}

function toErr(e: unknown): { ok: false; message: string } {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

export async function addFarmAction(formData: FormData): Promise<Result> {
  const body = buildBody(formData);
  if (!body.name || !isFinite(body.latitude) || !isFinite(body.longitude)) {
    return { ok: false, message: "Name and a map location are required." };
  }
  try {
    await createFarm(body);
    revalidatePath("/farms");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toErr(e);
  }
}

export async function updateFarmAction(id: number, formData: FormData): Promise<Result> {
  const body = buildBody(formData);
  if (!body.name || !isFinite(body.latitude) || !isFinite(body.longitude)) {
    return { ok: false, message: "Name and a map location are required." };
  }
  try {
    await updateFarm(id, body);
    revalidatePath("/farms");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toErr(e);
  }
}

export async function deleteFarmAction(id: number): Promise<Result> {
  try {
    await deleteFarm(id);
    revalidatePath("/farms");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toErr(e);
  }
}
