"use client";

import { useEffect } from "react";

// Anonymous traffic beacon for the admin stats.
//
// A "visit" is only reported once the tab has been *visible* for DWELL_MS.
// This is the anti-crawler gate that matters: bots (including the ones that
// spoof a real Chrome user agent, which no UA blocklist can catch) fetch a
// page, execute its JS and leave within a second, so they never reach the
// threshold. Afterwards a heartbeat every 2 minutes keeps the live count
// current. The id is a random token in a plain cookie so server-side API
// calls (listing views) tag the same visitor; it carries no identity.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.fermachi.com";
const HEARTBEAT_MS = 2 * 60 * 1000;
const DWELL_MS = 5000;

function visitorId(): string {
  const m = document.cookie.match(/(?:^|;\s*)fv_id=([^;]+)/);
  const id = m?.[1] ?? crypto.randomUUID();
  // Refresh the cookie either way (rolling 2-year expiry).
  document.cookie = `fv_id=${id}; path=/; max-age=${60 * 60 * 24 * 730}; samesite=lax`;
  return id;
}

/** The admin's own dashboard session is not traffic; don't let it count itself. */
function onAdmin(): boolean {
  return window.location.pathname.startsWith("/admin");
}

function ping(newSession: boolean) {
  if (onAdmin()) return;
  fetch(`${API_BASE}/api/metrics/visit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ visitor_id: visitorId(), platform: "web", new_session: newSession }),
    keepalive: true,
  }).catch(() => undefined); // analytics must never surface as an error
}

export function VisitTracker() {
  useEffect(() => {
    let visibleMs = 0;
    let since = document.visibilityState === "visible" ? Date.now() : 0;
    let counted = sessionStorage.getItem("fv_session") === "1";
    let heartbeat: ReturnType<typeof setInterval> | undefined;

    // Already-counted session (a client navigation or a reload): just resume
    // the heartbeat, the dwell gate was passed earlier.
    const startHeartbeat = () => {
      heartbeat ??= setInterval(() => {
        if (!document.hidden) ping(false);
      }, HEARTBEAT_MS);
    };
    if (counted) {
      ping(false);
      startHeartbeat();
    }

    const tick = setInterval(() => {
      if (document.visibilityState === "visible") {
        if (!since) since = Date.now();
        visibleMs += Date.now() - since;
        since = Date.now();
      } else {
        since = 0;
      }
      if (!counted && visibleMs >= DWELL_MS && !onAdmin()) {
        counted = true;
        sessionStorage.setItem("fv_session", "1");
        ping(true);
        startHeartbeat();
      }
    }, 1000);

    return () => {
      clearInterval(tick);
      if (heartbeat) clearInterval(heartbeat);
    };
  }, []);
  return null;
}
