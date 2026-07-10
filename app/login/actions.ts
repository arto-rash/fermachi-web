"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch, apiFetchPublic, ApiError, TOKEN_COOKIE } from "@/lib/api";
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
  await postAuthRedirect();
  return { ok: true };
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
