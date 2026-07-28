"use client";

import { useEffect } from "react";

// Anonymous traffic beacon for the admin stats: one "visit" per browser
// session, then a heartbeat every 2 minutes while the tab is visible (that's
// what the live-visitor count reads). The id is a random token in a plain
// cookie so server-side API calls (listing views) tag the same visitor; it
// carries no identity and is never joined to the account beyond user_id.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.fermachi.com";
const HEARTBEAT_MS = 2 * 60 * 1000;

function visitorId(): string {
  const m = document.cookie.match(/(?:^|;\s*)fv_id=([^;]+)/);
  const id = m?.[1] ?? crypto.randomUUID();
  // Refresh the cookie either way (rolling 2-year expiry).
  document.cookie = `fv_id=${id}; path=/; max-age=${60 * 60 * 24 * 730}; samesite=lax`;
  return id;
}

function ping(newSession: boolean) {
  fetch(`${API_BASE}/api/metrics/visit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ visitor_id: visitorId(), platform: "web", new_session: newSession }),
    keepalive: true,
  }).catch(() => undefined); // analytics must never surface as an error
}

export function VisitTracker() {
  useEffect(() => {
    if (!sessionStorage.getItem("fv_session")) {
      sessionStorage.setItem("fv_session", "1");
      ping(true);
    } else {
      ping(false);
    }
    const timer = setInterval(() => {
      if (!document.hidden) ping(false);
    }, HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, []);
  return null;
}
