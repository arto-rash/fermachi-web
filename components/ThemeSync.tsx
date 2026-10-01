"use client";

import { useEffect } from "react";
import { applyTheme, readThemeCookie, subscribeTheme } from "@/lib/theme";

/**
 * Keeps <html data-theme> equal to the saved choice. The root layout sets it
 * on the server, but a cached render (staleTimes, back/forward cache, a
 * refresh racing a switch) can put an older value back; this puts it right.
 */
export function ThemeSync() {
  useEffect(() => {
    const sync = () => applyTheme(readThemeCookie());
    sync();
    // Anything that rewrites the attribute (a stale layout render) is undone.
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const unsubscribe = subscribeTheme(sync);
    return () => {
      mo.disconnect();
      unsubscribe();
    };
  }, []);
  return null;
}
