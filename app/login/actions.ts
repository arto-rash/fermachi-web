"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { apiFetch, apiFetchPublic, ApiError, TOKEN_COOKIE } from "@/lib/api";
import { createFarm, updateProfile, uploadImage } from "@/lib/services";
import { homeForRoles } from "@/lib/session";
import type { AuthResponse, Envelope, Role, User } from "@/lib/api-types";

export type AuthState =
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> }
  | { ok: true };

async function persistToken(token: string) {
  const c = await cookies();
  c.set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

function toState(e: unknown): AuthState {
  if (e instanceof ApiError) {
    const body = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    return {
      ok: false,
      message: body?.message || e.message || "Request failed",
      fieldErrors: body?.errors,
    };
  }
  return { ok: false, message: (e as Error)?.message ?? "Unknown error" };
}

async function postAuthRedirect(): Promise<never> {
  let me: User | null = null;
  try {
    const r = await apiFetch<Envelope<User>>("/auth/me");
    me = r.data;
  } catch {
    me = null;
  }
  redirect(homeForRoles(me?.roles ?? []));
}

export async function loginAction(
  _prev: AuthState | null,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { ok: false, message: "Email and password are required" };

  try {
    const res = await apiFetchPublic<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email, password, device_name: "fermachi-web" },
    });
    await persistToken(res.token);
  } catch (e) {
    return toState(e);
  }
  await postAuthRedirect();
  return { ok: true };
}

export async function registerAction(
  _prev: AuthState | null,
  formData: FormData,
): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const password_confirmation = String(formData.get("password_confirmation") ?? "");
  const role = String(formData.get("role") ?? "member") as Role;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const region = String(formData.get("region") ?? "").trim() || null;
  const country = String(formData.get("country") ?? "").trim() || null;
  const locale = String(formData.get("locale") ?? "az").trim() || "az";
  const acceptTerms = formData.get("accept_terms") === "on";

  if (!name || !email || !password) {
    return { ok: false, message: "Name, email, and password are required" };
  }
  if (password !== password_confirmation) {
    return { ok: false, message: "Passwords do not match" };
  }
  if (!acceptTerms) {
    return { ok: false, message: "Please accept the terms to continue" };
  }

  try {
    const res = await apiFetchPublic<AuthResponse>("/auth/register", {
      method: "POST",
      body: {
        name,
        email,
        password,
        password_confirmation,
        role,
        phone,
        region,
        country,
        locale,
        accept_terms: acceptTerms,
      },
    });
    await persistToken(res.token);
  } catch (e) {
    return toState(e);
  }
  // No redirect here: the client wizard keeps the newly-authenticated member on
  // the sector + location steps (the token cookie is already set).
  return { ok: true };
}

/**
 * Pre-check that an email + phone are still free so the wizard blocks on step 1
 * instead of only failing at the final submit (#4). Returns the same
 * `fieldErrors` shape as register; messages come back localized (X-Locale).
 */
export async function checkAvailabilityAction(input: {
  email: string;
  phone?: string | null;
}): Promise<AuthState> {
  try {
    await apiFetchPublic("/auth/check", {
      method: "POST",
      body: { email: input.email, phone: input.phone || null },
    });
  } catch (e) {
    return toState(e);
  }
  return { ok: true };
}

/**
 * Programmatic sign-up for the registration wizard: takes the step-1 fields as a
 * plain object (not a form), creates the account and sets the token cookie, but
 * does NOT redirect — the wizard advances to the sector + location steps itself.
 */
export async function registerUserAction(input: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  phone?: string | null;
  region?: string | null;
  country?: string | null;
  locale: string;
  accept_terms: boolean;
}): Promise<AuthState> {
  if (!input.name || !input.email || !input.password) {
    return { ok: false, message: "Name, email, and password are required" };
  }
  if (input.password !== input.password_confirmation) {
    return { ok: false, message: "Passwords do not match" };
  }
  if (!input.accept_terms) {
    return { ok: false, message: "Please accept the terms to continue" };
  }
  try {
    const res = await apiFetchPublic<AuthResponse>("/auth/register", {
      method: "POST",
      body: { ...input, role: "member" as Role },
    });
    await persistToken(res.token);
  } catch (e) {
    return toState(e);
  }
  return { ok: true };
}

/**
 * Optional profile photo from the registration wizard: uploads the file and sets
 * it as the member's avatar. Runs after the account exists (cookie authed).
 * Best-effort — a failure just means they add a photo later on the profile page.
 */
export async function uploadAndSetAvatarAction(formData: FormData): Promise<{ ok: boolean }> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false };
  try {
    const { url } = await uploadImage(file);
    await updateProfile({ avatar_url: url });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/**
 * Auto-creates the member's first təsərrüfat from the registration wizard
 * (sectors + map location). Best-effort — the member is already registered, so a
 * failure just means they add a farm later.
 */
export async function createOnboardingFarmAction(input: {
  name: string;
  latitude: number;
  longitude: number;
  region?: string | null;
  sector_ids: number[];
}): Promise<{ ok: boolean }> {
  try {
    await createFarm({
      name: input.name,
      latitude: input.latitude,
      longitude: input.longitude,
      region: input.region ?? null,
      sector_ids: input.sector_ids,
    });
    revalidatePath("/farmer");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function logoutAction(): Promise<void> {
  try {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => undefined);
  } finally {
    const c = await cookies();
    c.delete(TOKEN_COOKIE);
  }
  redirect("/login");
}
