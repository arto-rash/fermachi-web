import { BrandMark } from "@/components/BrandMark";
import { LocaleToggle } from "@/components/LocaleToggle";
import { getT } from "@/lib/locale";
import type { ReactNode } from "react";

// The app's brand green, fixed in both appearances (auth_hero.dart uses
// AppColors.primary, not the theme's primary).
export const AUTH_GREEN = "#1f6b3a";

/**
 * The frame behind /login and /register, as in the app.
 * - Phone and tablet: a green hero with a rounded bottom (logo, "Fermachi",
 *   the intro), the form card overlapping it. The register wizard draws its
 *   own green step header instead (`hero={false}`).
 * - Laptop: a split screen, the green brand panel left and the form right.
 */
export async function AuthShell({ children, hero = true }: { children: ReactNode; hero?: boolean }) {
  const t = await getT();
  return (
    <div className="flex min-h-dvh bg-[var(--background)]">
      <div className="hidden flex-1 flex-col justify-between p-12 text-white lg:flex" style={{ background: AUTH_GREEN }}>
        <div className="flex items-center gap-2.5">
          <BrandMark size={38} reversed />
          <span className="text-lg font-bold tracking-tight">{t.brand.name}</span>
        </div>
        <div>
          <h1 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">{t.landing.promoTitle}</h1>
          <p className="mt-4 max-w-md text-white/80">{t.login.intro}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            {["0 ₼", "0%", "24/7"].map((v, i) => (
              <span key={v} className="rounded-full bg-white/[0.12] px-4 py-1.5 text-sm font-semibold">
                {v}{" "}
                <span className="font-normal text-white/75">{[t.landing.factFree, t.landing.factCommission, t.landing.factAi][i]}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="text-xs text-white/70">{t.landing.demoFooter}</div>
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col lg:items-center lg:justify-center lg:p-6">
        <div className="absolute right-4 top-4 z-10">
          <LocaleToggle />
        </div>
        {hero && (
          <div
            className="rounded-b-[30px] px-6 pb-[68px] pt-14 text-center text-white lg:hidden"
            style={{ background: AUTH_GREEN }}
          >
            <BrandMark size={52} reversed className="mx-auto" />
            <div className="mt-3 text-[28px] font-extrabold tracking-[-0.4px]">{t.brand.name}</div>
            <p className="mx-auto mt-1 max-w-[300px] text-[13px] text-white/80">{t.login.intro}</p>
          </div>
        )}
        <div className={`mx-auto w-full max-w-md ${hero ? "-mt-11 px-6 pb-8 lg:mt-0 lg:px-0 lg:pb-0" : ""}`}>{children}</div>
      </div>
    </div>
  );
}
