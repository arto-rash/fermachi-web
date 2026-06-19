import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { apiFetch, ApiError, getToken } from "./api";
import type { Envelope, Role, User } from "./api-types";

/**
 * Returns the current authenticated user, or null if unauthenticated/expired token.
 * Wrapped in React cache() so the layout and the page (and anything else) share a
 * SINGLE /auth/me request per render instead of refetching it each call.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = await getToken();
  if (!token) return null;
  try {
    const res = await apiFetch<Envelope<User>>("/auth/me");
    return res.data;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
});

/** Use in protected pages. Redirects to /login if not authed. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Use in role-specific layouts. Redirects to /login if not authed, or `/` if wrong role. */
export async function requireRole(role: Role): Promise<User> {
  const user = await requireUser();
  if (!user.roles?.includes(role)) {
    // Send them to their actual home.
    redirect(homeForRoles(user.roles));
  }
  return user;
}

export function homeForRoles(roles: Role[] = []): string {
  if (roles.includes("admin")) return "/admin";
  if (roles.includes("operator")) return "/operator";
  // Every member can both buy and sell – the marketplace is their home.
  return "/farmer";
}
