import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { requireRole } from "@/lib/session";
import { adminGetLegal } from "@/lib/services";
import { LegalEditor } from "./LegalEditor";

export const dynamic = "force-dynamic";

export default async function AdminLegalPage() {
  await requireRole("admin");
  const [t, docs] = await Promise.all([getT(), adminGetLegal()]);

  return (
    <div>
      <PageHeader title={t.admin.legal.title} subtitle={t.admin.legal.subtitle} />
      <LegalEditor docs={docs} />
    </div>
  );
}
