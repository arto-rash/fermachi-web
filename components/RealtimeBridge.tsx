"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Echo from "laravel-echo";
import Pusher from "pusher-js";

// Read the public API base directly – importing lib/api here would pull in
// next/headers (server-only) and break the client bundle.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.fermachi.com";

/**
 * Browser-side realtime: subscribes to the signed-in user's private channel
 * (Laravel Reverb over the Pusher protocol) and refreshes the route whenever a
 * notification or message arrives, so the bell and chat update live instead of
 * polling. Mounted in the app shell with a token read server-side (the auth
 * cookie is httpOnly, so the token is passed in as a prop).
 *
 * Degrades silently: if Reverb is unreachable, server-side data is still
 * correct on the next navigation/refresh.
 */
const REVERB_KEY = process.env.NEXT_PUBLIC_REVERB_KEY ?? "5xttexbrhjcfr5lfzot4";

function reverbHost(): string {
  if (process.env.NEXT_PUBLIC_REVERB_HOST) return process.env.NEXT_PUBLIC_REVERB_HOST;
  try {
    return new URL(API_BASE).hostname;
  } catch {
    return "localhost";
  }
}

export function RealtimeBridge({ token, userId }: { token: string; userId: number }) {
  const router = useRouter();

  useEffect(() => {
    if (!token) return;

    const scheme = process.env.NEXT_PUBLIC_REVERB_SCHEME ?? (API_BASE.startsWith("https") ? "https" : "http");
    // Behind nginx+TLS in prod, Reverb is served on 443; locally it's 8080.
    const port = Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? (scheme === "https" ? 443 : 8080));

    const echo = new Echo({
      broadcaster: "reverb",
      Pusher,
      key: REVERB_KEY,
      wsHost: reverbHost(),
      wsPort: port,
      wssPort: port,
      forceTLS: scheme === "https",
      enabledTransports: ["ws", "wss"],
      authEndpoint: `${API_BASE}/broadcasting/auth`,
      bearerToken: token,
      auth: { headers: { Accept: "application/json" } },
    });

    const channel = echo.private(`App.Models.User.${userId}`);
    channel.listen(".notification.created", () => router.refresh());
    channel.listen(".message.sent", () => router.refresh());

    // FermachiAI streams its reply on this same user channel. Forward the chunks
    // to the AI chat via a window event so it can render them without opening a
    // second socket or learning the (httpOnly) token.
    const forwardAi = (payload: unknown) =>
      window.dispatchEvent(new CustomEvent("ai:reply", { detail: payload }));
    channel.listen(".ai.reply.delta", forwardAi);
    channel.listen(".ai.reply.done", forwardAi);

    return () => {
      try {
        echo.leave(`App.Models.User.${userId}`);
        echo.disconnect();
      } catch {
        // ignore teardown errors
      }
    };
  }, [token, userId, router]);

  return null;
}
