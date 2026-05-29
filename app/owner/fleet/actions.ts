"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { createOwnerTractor, deleteOwnerTractor, updateOwnerTractor, type OwnerTractorBody } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): Result {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

function parseBody(formData: FormData): OwnerTractorBody {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const num = (k: string): number | null => {
    const v = get(k);
    if (!v) return null;
    const n = Number(v);
    return isFinite(n) ? n : null;
  };
  const intArr = (k: string): number[] =>
    formData
      .getAll(k)
      .map((v) => Number(v))
      .filter((n) => isFinite(n));

  const status = get("status") as OwnerTractorBody["status"];
  return {
    make: get("make"),
    model: get("model"),
    name: get("name") || null,
    year: num("year"),
    horsepower: num("horsepower"),
    registration_number: get("registration_number") || null,
    status: status || null,
    hourly_rate: num("hourly_rate"),
    daily_rate: num("daily_rate"),
    per_hectare_rate: num("per_hectare_rate"),
    current_lat: num("current_lat"),
    current_lng: num("current_lng"),
    service_radius_km: num("service_radius_km"),
    description: get("description") || null,
    services: intArr("services"),
    implements: intArr("implements"),
  };
}

export async function addTractorAction(formData: FormData): Promise<Result> {
  try {
    const body = parseBody(formData);
    if (!body.make || !body.model) return { ok: false, message: "Make and model are required." };
    await createOwnerTractor(body);
    revalidatePath("/owner/fleet");
    revalidatePath("/owner");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function editTractorAction(id: number, formData: FormData): Promise<Result> {
  try {
    const body = parseBody(formData);
    if (!body.make || !body.model) return { ok: false, message: "Make and model are required." };
    await updateOwnerTractor(id, body);
    revalidatePath(`/owner/fleet/${id}`);
    revalidatePath("/owner/fleet");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function deleteTractorAction(id: number): Promise<Result> {
  try {
    await deleteOwnerTractor(id);
    revalidatePath("/owner/fleet");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
