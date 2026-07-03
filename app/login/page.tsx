import { LoginForm } from "./LoginForm";
import { LocaleToggle } from "@/components/LocaleToggle";
import { getCurrentUser, homeForRoles } from "@/lib/session";
import { getT } from "@/lib/locale";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(homeForRoles(user.roles));
  const t = await getT();
  const sp = await searchParams;
  const mode = sp.mode === "register" ? "register" : "login";
  return (
    <div className="min-h-screen flex">
      {/* Brand panel: same green hero language as the app's page headers. */}
      <div className="hero-panel flex-1 hidden lg:flex flex-col justify-between p-12">
        <div className="relative z-10 flex items-center gap-2.5">
          <span className="logo-mark grid h-10 w-10 place-items-center rounded-2xl">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="font-bold text-lg tracking-tight">{t.brand.name}</span>
        </div>
        <div className="relative z-10">
          <h1 className="text-4xl xl:text-5xl font-extrabold leading-tight tracking-tight max-w-md">
            {t.landing.promoTitle}
          </h1>
          <p className="mt-4 text-white/80 max-w-md">{t.landing.promoBlurb}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            {["0 ₼", "5%", "24/7"].map((v, i) => (
              <span
                key={v}
                className="rounded-full bg-white/12 ring-1 ring-white/20 px-4 py-1.5 text-sm font-semibold"
              >
                {v}{" "}
                <span className="font-normal text-white/75">
                  {[t.landing.factFree, t.landing.factCommission, t.landing.factAi][i]}
                </span>
              </span>
            ))}
          </div>
        </div>
        <div className="relative z-10 text-xs text-white/70">{t.landing.demoFooter}</div>
      </div>
      <div className="flex-1 flex items-center justify-center p-6 relative">
        <div className="absolute top-4 right-4">
          <LocaleToggle />
        </div>
        <div className="w-full max-w-md">
          <LoginForm initialMode={mode} />
        </div>
      </div>
    </div>
  );
}
