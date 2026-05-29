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
      <div className="flex-1 hidden lg:flex flex-col justify-between p-12 bg-[#1f6b3a] text-white">
        <div className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-lg flex items-center justify-center bg-white text-[#1f6b3a] font-bold">
            H
          </span>
          <span className="font-semibold">{t.brand.name}</span>
        </div>
        <div>
          <h1 className="text-4xl font-semibold leading-tight max-w-md">
            {t.landing.promoTitle}
          </h1>
          <p className="mt-4 text-white/85 max-w-md">{t.landing.promoBlurb}</p>
        </div>
        <div className="text-xs text-white/70">{t.landing.demoFooter}</div>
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
