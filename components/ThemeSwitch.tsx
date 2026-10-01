"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/components/LocaleProvider";
import { SegmentedPills } from "@/components/ui";
import { readThemeCookie, setTheme, subscribeTheme, type ThemeMode } from "@/lib/theme";

/**
 * Profile > Appearance: System / Light / Dark, as in the app. The selection is
 * read from the cookie, not kept in state: a cached copy of this page could
 * otherwise show the choice from before the last switch.
 */
export function ThemeSwitch({ initial }: { initial: ThemeMode }) {
  const t = useT();
  const mode = useSyncExternalStore(subscribeTheme, readThemeCookie, () => initial);

  return (
    <SegmentedPills<ThemeMode>
      value={mode}
      onChange={setTheme}
      options={[
        { value: "system", label: t.profile.themeSystem, icon: "phone" },
        { value: "light", label: t.profile.themeLight, icon: "sun" },
        { value: "dark", label: t.profile.themeDark, icon: "moon" },
      ]}
    />
  );
}
