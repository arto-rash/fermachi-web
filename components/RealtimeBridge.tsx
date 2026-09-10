"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getEcho } from "@/lib/echo-client";

/**
 * Browser-side realtime: subscribes to the signed-in user's private channel
 * (Laravel Reverb over the Pusher protocol) and refreshes the route whenever a
 * notification or message arrives, so the bell and chat update live instead of
 * polling. Mounted in the app shell with a token read server-side (the auth
 * cookie is httpOnly, so the token is passed in as a prop). The socket itself
 * is shared (lib/echo-client) with any page that listens to a public channel.
 *
 * Degrades silently: if Reverb is unreachable, server-side data is still
 * correct on the next navigation/refresh.
 */
export function RealtimeBridge({ token, userId }: { token: string; userId: number }) {
  const router = useRouter();

  useEffect(() => {
    if (!token) return;

    const echo = getEcho(token);
    const name = `App.Models.User.${userId}`;
    const channel = echo.private(name);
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
        echo.leave(name);
      } catch {
        // ignore teardown errors
      }
    };
  }, [token, userId, router]);

  return null;
}
