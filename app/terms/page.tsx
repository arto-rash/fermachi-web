import { LegalPage } from "@/components/LegalPage";
import { getLocale, getT } from "@/lib/locale";
import { TERMS } from "@/lib/legal";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const [locale, t] = await Promise.all([getLocale(), getT()]);

  return <LegalPage doc={TERMS[locale]} brand={t.brand.name} />;
}
