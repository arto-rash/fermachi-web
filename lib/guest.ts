/**
 * Guest-mode routing helpers. Browsing is open to everyone; every *action*
 * (ordering, messaging, listing something) sends a signed-out visitor to
 * /login carrying where they were and what they were trying to do, so they
 * land back on the same page afterwards instead of on a generic dashboard.
 *
 * Pure functions — safe in both server and client components.
 */

/** Why a guest was bounced, so the auth screen can say something useful. */
export type GuestReason = "order" | "request" | "sell" | "message" | "ai" | "account" | "bid";

/**
 * A same-origin path to return to after signing in. Anything else (absolute
 * URLs, protocol-relative "//evil.com") is rejected — an open redirect on the
 * login screen is a phishing primitive.
 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  // Never bounce back into the auth screens themselves.
  if (/^\/(login|register|forgot-password)\b/.test(next)) return null;
  return next;
}

/** Build the sign-in link for a gated action. */
export function loginHref(next?: string | null, reason?: GuestReason): string {
  const sp = new URLSearchParams();
  const safe = safeNext(next);
  if (safe) sp.set("next", safe);
  if (reason) sp.set("reason", reason);
  const qs = sp.toString();
  return qs ? `/login?${qs}` : "/login";
}

/** Same, for visitors who clearly need an account rather than a session. */
export function registerHref(next?: string | null, reason?: GuestReason): string {
  const href = loginHref(next, reason);
  return href.replace("/login", "/register");
}
