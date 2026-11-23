"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { apiFetch, apiFetchPublic, ApiError, TOKEN_COOKIE } from "@/lib/api";
import { createFarm, updateProfile, uploadImage } from "@/lib/services";
import { homeForRoles } from "@/lib/session";
import { safeNext } from "@/lib/guest";
import type { AuthResponse, Envelope, User } from "@/lib/api-types";

/** What a one-time code is for. Tokens are bound to their purpose server-side. */
export type OtpPurpose = "register" | "password_reset";

export type AuthState =
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> }
  | { ok: true; userId?: number };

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

async function postAuthRedirect(next?: string | null): Promise<never> {
  let me: User | null = null;
  try {
    const r = await apiFetch<Envelope<User>>("/auth/me");
    me = r.data;
  } catch {
    me = null;
  }
  // Resume whatever the visitor was doing before the sign-in wall, when the
  // form carried a safe same-origin path; otherwise their role's home.
  redirect(next ?? homeForRoles(me?.roles ?? []));
}

export async function loginAction(
  _prev: AuthState | null,
  formData: FormData,
): Promise<AuthState> {
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? "") || null);
  if (!phone || !password) return { ok: false, message: "Phone and password are required" };

  try {
    const res = await apiFetchPublic<AuthResponse>("/auth/login", {
      method: "POST",
      body: { phone, password, device_name: "fermachi-web" },
    });
    await persistToken(res.token);
  } catch (e) {
    return toState(e);
  }
  await postAuthRedirect(next);
  return { ok: true };
}

/**
 * Send a code by SMS. Also the wizard's step-1 gate: a number that is already
 * registered comes back as a 422 on `phone` and costs no SMS. A 422 here is also
 * how the resend cooldown and the per-number daily cap surface.
 *
 * For `password_reset` an unknown number answers 200 and sends nothing, so this
 * cannot be used to find out who is registered — always advance the UI.
 */
export async function requestOtpAction(
  phone: string,
  purpose: OtpPurpose,
): Promise<AuthState & { resendIn?: number }> {
  try {
    const res = await apiFetchPublic<{ sent: boolean; expires_in: number; resend_in: number }>(
      "/auth/otp/request",
      { method: "POST", body: { phone, purpose } },
    );
    return { ok: true, resendIn: res.resend_in };
  } catch (e) {
    return toState(e);
  }
}

/** Answer the code. The token is the proof to hand to register / password reset. */
export async function verifyOtpAction(
  phone: string,
  code: string,
  purpose: OtpPurpose,
): Promise<AuthState & { token?: string }> {
  try {
    const res = await apiFetchPublic<{ token: string; expires_in: number }>("/auth/otp/verify", {
      method: "POST",
      body: { phone, code, purpose },
    });
    return { ok: true, token: res.token };
  } catch (e) {
    return toState(e);
  }
}

/** Finish a forgotten-password flow with a token from verifyOtpAction. */
export async function resetPasswordAction(input: {
  phone: string;
  otp_token: string;
  password: string;
  password_confirmation: string;
}): Promise<AuthState> {
  try {
    await apiFetchPublic("/auth/password/reset", { method: "POST", body: input });
  } catch (e) {
    return toState(e);
  }
  return { ok: true };
}

/**
 * Programmatic sign-up for the registration wizard: takes the step-1 fields as a
 * plain object (not a form), creates the account and sets the token cookie, but
 * does NOT redirect — the wizard advances to the photo, sector + location steps
 * itself. `otp_token` proves the number is theirs; without it there is no account.
 */
export async function registerUserAction(input: {
  name: string;
  phone: string;
  otp_token: string;
  password: string;
  password_confirmation: string;
  /** Optional contact detail, not identity. Omitted when blank. */
  email?: string | null;
  region?: string | null;
  country?: string | null;
  locale: string;
  /** Home point, once picked on the map (farmers also get a farm from it). */
  home_lat?: number | null;
  home_lng?: number | null;
  /** How the member self-identified in the wizard (fermer / təchizatçı). */
  is_farmer?: boolean;
  is_seller?: boolean;
  /** Tractor side; owner and operator finish their setup from Profile. */
  is_tractor_owner?: boolean;
  is_operator?: boolean;
  accept_terms: boolean;
}): Promise<AuthState> {
  if (!input.name || !input.phone || !input.password) {
    return { ok: false, message: "Name, phone, and password are required" };
  }
  if (input.password !== input.password_confirmation) {
    return { ok: false, message: "Passwords do not match" };
  }
  if (!input.accept_terms) {
    return { ok: false, message: "Please accept the terms to continue" };
  }
  const { email, ...rest } = input;
  let userId: number | undefined;
  try {
    const res = await apiFetchPublic<AuthResponse>("/auth/register", {
      method: "POST",
      body: { ...rest, ...(email ? { email } : {}) },
    });
    await persistToken(res.token);
    userId = res.user?.id;
  } catch (e) {
    return toState(e);
  }
  // The new id goes into the marketing sign_up event (RegisterWizard).
  return { ok: true, userId };
}

/**
 * Upsert the member's supplier (təchizatçı) business identity from the wizard,
 * after the account exists (cookie authed). Best-effort at signup; also called
 * from the profile page where the VÖEN a first sale needs gets added.
 */
export async function sellerProfileAction(input: {
  business_name: string;
  voen?: string | null;
  category_ids?: number[];
}): Promise<AuthState> {
  try {
    await apiFetch("/seller-profile", {
      method: "PUT",
      body: {
        business_name: input.business_name,
        voen: input.voen ?? null,
        category_ids: input.category_ids ?? [],
      },
    });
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
    revalidatePath("/");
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
