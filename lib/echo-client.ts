"use client";

import Echo from "laravel-echo";
import Pusher from "pusher-js";

// Read the public API base directly – importing lib/api here would pull in
// next/headers (server-only) and break the client bundle.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.fermachi.com";
const REVERB_KEY = process.env.NEXT_PUBLIC_REVERB_KEY ?? "5xttexbrhjcfr5lfzot4";

function reverbHost(): string {
  if (process.env.NEXT_PUBLIC_REVERB_HOST) return process.env.NEXT_PUBLIC_REVERB_HOST;
  try {
    return new URL(API_BASE).hostname;
  } catch {
    return "localhost";
  }
}

let instance: Echo<"reverb"> | null = null;
let instanceToken: string | null | undefined;

/**
 * The one browser socket to Reverb. Every component that listens (the app
 * shell's user channel, an auction page's public lot channel) shares it, so
 * a page never opens two connections. A guest passes `null` and can still
 * subscribe to public channels; a sign-in/out (different token) replaces the
 * socket. Callers only ever `leave()` their own channel, never disconnect.
 */
export function getEcho(token: string | null): Echo<"reverb"> {
  if (instance && instanceToken === token) return instance;

  if (instance) {
    try {
      instance.disconnect();
    } catch {
      // ignore teardown errors
    }
  }

  const scheme = process.env.NEXT_PUBLIC_REVERB_SCHEME ?? (API_BASE.startsWith("https") ? "https" : "http");
  // Behind nginx+TLS in prod, Reverb is served on 443; locally it's 8080.
  const port = Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? (scheme === "https" ? 443 : 8080));

  instance = new Echo({
    broadcaster: "reverb",
    Pusher,
    key: REVERB_KEY,
    wsHost: reverbHost(),
    wsPort: port,
    wssPort: port,
    forceTLS: scheme === "https",
    enabledTransports: ["ws", "wss"],
    authEndpoint: `${API_BASE}/broadcasting/auth`,
    bearerToken: token ?? undefined,
    auth: { headers: { Accept: "application/json" } },
  });
  instanceToken = token;
  return instance;
}
