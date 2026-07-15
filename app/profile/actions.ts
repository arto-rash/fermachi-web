"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError, TOKEN_COOKIE } from "@/lib/api";
import { deleteAccount, updateProfile, uploadImage, type UpdateProfileBody } from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

/** Soft-close the account (#5). On success clears the session + redirects to login. */
export async function deleteAccountAction(): Promise<{ ok: boolean; message?: string }> {
  try {
    await deleteAccount();
  } catch (e) {
    return err(e);
  }
  const c = await cookies();
  c.delete(TOKEN_COOKIE);
  redirect("/login");
}

function err(e: unknown): { ok: false; message: string } {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

export type UploadResult =
  | { ok: true; url: string }
  | { ok: false; message: string };

/** Upload an avatar image (forwarded from the client) and return its stored URL. */
export async function uploadImageAction(formData: FormData): Promise<UploadResult> {
  try {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: "No file selected." };
    }
    const res = await uploadImage(file);
    return { ok: true, url: res.url };
  } catch (e) {
    return err(e);
  }
}

/** Build a profile patch from the form. Only `name` is required when present. */
function buildBody(formData: FormData): UpdateProfileBody {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  return {
    name: get("name"),
    // No `phone`: it is the sign-in identity and the API rejects it here.
    // Blank email clears it.
    email: get("email") || null,
    avatar_url: get("avatar_url") || null,
    region: get("region") || null,
    // 2-letter ISO code, stored lower-case to match the rest of the app.
    country: get("country").toLowerCase() || null,
  };
}

export async function updateProfileAction(formData: FormData): Promise<Result> {
  try {
    const body = buildBody(formData);
    if (!body.name) return { ok: false, message: "Name is required." };
    await updateProfile(body);
    revalidatePath("/profile");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
