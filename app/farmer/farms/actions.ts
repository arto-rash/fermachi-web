"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { createFarm } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

export async function addFarmAction(formData: FormData): Promise<Result> {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const num = (k: string) => {
    const v = get(k);
    return v ? Number(v) : NaN;
  };
  const body = {
    name: get("name"),
    address: get("address") || null,
    region: get("region") || null,
    country: get("country") || null,
    latitude: num("latitude"),
    longitude: num("longitude"),
    size_hectares: num("size_hectares"),
    primary_crop: get("primary_crop") || null,
    soil_type: get("soil_type") || null,
    notes: get("notes") || null,
  };
  if (!body.name || !isFinite(body.latitude) || !isFinite(body.longitude) || !isFinite(body.size_hectares)) {
    return { ok: false, message: "Name, latitude, longitude and size are required." };
  }
  try {
    await createFarm(body);
    revalidatePath("/farmer/farms");
    revalidatePath("/farmer");
    return { ok: true };
  } catch (e) {
    if (e instanceof ApiError) {
      const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
      const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
      return { ok: false, message: detail || b?.message || e.message };
    }
    return { ok: false, message: (e as Error).message };
  }
}
