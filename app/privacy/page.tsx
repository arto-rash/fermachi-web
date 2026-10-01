import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LegalView } from "@/components/LegalView";
import type { LegalDoc } from "@/lib/api-types";
import { fmtDate } from "@/lib/format";
import { PRIVACY } from "@/lib/legal";
import { getLocale, getT } from "@/lib/locale";
import { getLegal } from "@/lib/services";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Məxfilik siyasəti",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const [locale, t] = await Promise.all([getLocale(), getT()]);

  let doc: LegalDoc | null = null;
  try {
    const docs = await getLegal("privacy");
    doc = docs.find((d) => d.locale === locale) ?? docs.find((d) => d.locale === "az") ?? docs[0] ?? null;
  } catch {
    doc = null;
  }

  // Resilient fallback to the bundled static copy if the API is unreachable.
  if (!doc) return <LegalPage doc={PRIVACY[locale]} brand={t.brand.name} contentsLabel={t.legal.contents} />;

  const updatedLabel = doc.updated_at ? `${t.legal.updated}: ${fmtDate(doc.updated_at, locale)}` : "";
  return <LegalView title={doc.title} updatedLabel={updatedLabel} html={doc.body} brand={t.brand.name} contentsLabel={t.legal.contents} />;
}
