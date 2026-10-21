import { cookies } from "next/headers";
import { PageHeader } from "@/components/AppShell";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { listCities } from "@/lib/services";
import { THEME_COOKIE, parseTheme } from "@/lib/theme";
import { ProfileView } from "./ProfileView";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const [user, t, jar, cities] = await Promise.all([requireUser(), getT(), cookies(), listCities().catch(() => [])]);
  return (
    <div>
      <PageHeader title={t.profile.title} />
      <ProfileView user={user} theme={parseTheme(jar.get(THEME_COOKIE)?.value)} cities={cities} />
    </div>
  );
}
