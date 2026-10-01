// System / Light / Dark, as in the app's Profile > Appearance. Stored in a cookie
// so the server can set data-theme on <html> and the page never flashes.
export const THEME_COOKIE = "hf_theme";
export const THEMES = ["system", "light", "dark"] as const;
export type ThemeMode = (typeof THEMES)[number];

/** The saved choice; without one the site is light (System is opt-in). */
export function parseTheme(raw: string | undefined): ThemeMode {
  return raw && (THEMES as readonly string[]).includes(raw) ? (raw as ThemeMode) : "light";
}

// ---- Browser side ---------------------------------------------------------
// The cookie is the one source of truth. The server reads it once per render,
// but cached pages (next.config staleTimes, back/forward cache) can come back
// with an older value, so the browser always re-reads it.

const THEME_EVENT = "hf-theme";

/** The saved choice, read from the cookie (browser only). */
export function readThemeCookie(): ThemeMode {
  const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
  return parseTheme(m?.[1]);
}

/** Puts the choice on <html>: "system" drops the attribute so the device decides. */
export function applyTheme(mode: ThemeMode) {
  const el = document.documentElement;
  if (mode === "system") {
    if (el.dataset.theme) delete el.dataset.theme;
  } else if (el.dataset.theme !== mode) {
    el.dataset.theme = mode;
  }
}

/** Saves and applies a choice, and tells every listener on the page. */
export function setTheme(mode: ThemeMode) {
  document.cookie = `${THEME_COOKIE}=${mode}; path=/; max-age=31536000; samesite=lax`;
  applyTheme(mode);
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** Calls back when the choice may have changed: here, in another tab, or
 *  when the page comes back from the back/forward cache. */
export function subscribeTheme(cb: () => void) {
  const onVisible = () => document.visibilityState === "visible" && cb();
  window.addEventListener(THEME_EVENT, cb);
  window.addEventListener("pageshow", cb);
  window.addEventListener("focus", cb);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    window.removeEventListener(THEME_EVENT, cb);
    window.removeEventListener("pageshow", cb);
    window.removeEventListener("focus", cb);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
