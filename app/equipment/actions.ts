"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import { requireRole } from "@/lib/session";
import {
  addCrewMember,
  adminUpdateEquipment,
  createEquipment,
  deleteEquipment,
  leaveEquipment,
  lookupCrewPhone,
  removeCrewMember,
  updateCrewMember,
  updateEquipment,
  type CrewAssign,
  type EquipmentBody,
} from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

function toErr(e: unknown): { ok: false; message: string } {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

/** Build an equipment body. `category_id` is the type ("other" / "" → free-text). */
function buildBody(formData: FormData): EquipmentBody {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v.trim() : "";
  };

  const rawType = get("category_id");
  const isOther = rawType === "" || rawType === "other";
  const category_id = isOther ? null : Number(rawType) || null;

  const fnRaw = get("function_ids");
  const function_ids = fnRaw
    ? fnRaw.split(",").map((s) => Number(s)).filter((n) => Number.isFinite(n))
    : [];

  const n = (k: string) => (get(k) ? Number(get(k).replace(",", ".")) : null);
  const servicesRaw = get("services");
  return {
    name: get("name"),
    serial_number: get("serial_number") || null,
    category_id,
    type_other: isOther ? get("type_other") || null : null,
    function_ids,
    notes: get("notes") || null,
    // Tractor details: present only when the type is tractor.
    ...(servicesRaw
      ? {
          services: JSON.parse(servicesRaw),
          make: get("make") || null,
          model: get("model") || null,
          year: n("year"),
          horsepower: n("horsepower"),
          plate_number: get("plate_number") || null,
          service_radius_km: n("service_radius_km"),
          ...(get("texpasport") ? { texpasport: get("texpasport") } : {}),
          ...(get("texpasport_back") ? { texpasport_back: get("texpasport_back") } : {}),
          ...(get("base_lat") ? { base_lat: n("base_lat"), base_lng: n("base_lng") } : {}),
        }
      : {}),
  };
}

export async function addEquipmentAction(formData: FormData): Promise<Result> {
  const body = buildBody(formData);
  if (!body.name) return { ok: false, message: "Name is required." };
  try {
    await createEquipment(body);
    revalidatePath("/equipment");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toErr(e);
  }
}

export async function updateEquipmentAction(id: number, formData: FormData): Promise<Result> {
  const body = buildBody(formData);
  if (!body.name) return { ok: false, message: "Name is required." };
  try {
    await updateEquipment(id, body);
    revalidatePath("/equipment");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toErr(e);
  }
}

export async function deleteEquipmentAction(id: number): Promise<Result> {
  try {
    await deleteEquipment(id);
    revalidatePath("/equipment");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toErr(e);
  }
}

/** Admin: correct a member's machine (PUT /admin/equipment/{id}); approval is kept. */
export async function adminUpdateEquipmentAction(id: number, formData: FormData): Promise<Result> {
  const body = buildBody(formData);
  if (!body.name) return { ok: false, message: "Name is required." };
  await requireRole("admin");
  try {
    await adminUpdateEquipment(id, body);
    revalidatePath("/admin/users", "layout");
    revalidatePath("/admin/approvals");
    return { ok: true };
  } catch (err) {
    return toErr(err);
  }
}

// ---- Crew: a company's operators ----

/** A crew save's result: the server's message per field (phone, name, equipment_ids). */
export type CrewResult = { ok: true } | { ok: false; message: string; fields: Record<string, string> };

function crewErr(e: unknown): { ok: false; message: string; fields: Record<string, string> } {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const fields: Record<string, string> = {};
    for (const [k, v] of Object.entries(b?.errors ?? {})) if (v?.[0]) fields[k.split(".")[0]] = v[0];
    return { ok: false, message: b?.message || e.message, fields };
  }
  return { ok: false, message: (e as Error).message, fields: {} };
}

function crewDone() {
  revalidatePath("/equipment");
}

/** Whether a number has an account (its name only). Null when it can't be checked. */
export async function lookupCrewAction(phone: string): Promise<{ exists: boolean; name: string | null } | null> {
  try {
    return await lookupCrewPhone(phone);
  } catch {
    return null;
  }
}

export async function addCrewAction(body: { phone: string; name?: string } & CrewAssign): Promise<CrewResult> {
  try {
    await addCrewMember(body);
    crewDone();
    return { ok: true };
  } catch (e) {
    return crewErr(e);
  }
}

export async function updateCrewAction(id: number, body: CrewAssign): Promise<CrewResult> {
  try {
    await updateCrewMember(id, body);
    crewDone();
    return { ok: true };
  } catch (e) {
    return crewErr(e);
  }
}

export async function removeCrewAction(id: number): Promise<Result> {
  try {
    await removeCrewMember(id);
    crewDone();
    return { ok: true };
  } catch (e) {
    return toErr(e);
  }
}

/** The operator leaves a company tractor. */
export async function leaveEquipmentAction(id: number): Promise<Result> {
  try {
    await leaveEquipment(id);
    crewDone();
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toErr(e);
  }
}
