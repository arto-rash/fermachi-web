import { LegalPage } from "@/components/LegalPage";
import { getLocale, getT } from "@/lib/locale";
import { PRIVACY } from "@/lib/legal";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const [locale, t] = await Promise.all([getLocale(), getT()]);

  return <LegalPage doc={PRIVACY[locale]} brand={t.brand.name} />;
}
