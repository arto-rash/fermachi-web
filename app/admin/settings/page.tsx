import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { requireRole } from "@/lib/session";
import { adminGetContact } from "@/lib/services";
import { ContactEditor } from "./ContactEditor";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireRole("admin");
  const [t, contact] = await Promise.all([getT(), adminGetContact()]);

  return (
    <div>
      <PageHeader title={t.admin.settings.title} subtitle={t.admin.settings.subtitle} />
      <ContactEditor initial={contact} />
    </div>
  );
}
