import { redirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { getTractorCatalog, listCategories, listFarms, pickArray } from "@/lib/services";
import { getT } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { TractorOrderWizard } from "./TractorOrderWizard";

export const dynamic = "force-dynamic";

/** Fermer → "Traktor sifariş et": one work, one farm, a date window and a price range. */
export default async function TractorOrderPage({ searchParams }: { searchParams: Promise<{ work?: string }> }) {
  const user = await requireUser();
  if (user.roles.includes("admin")) redirect("/?browse=1");
  const [t, catalog, farms, categories, { work }] = await Promise.all([
    getT(),
    getTractorCatalog(),
    listFarms().then(pickArray),
    listCategories(),
    searchParams,
  ]);
  // Arriving from the request form: one work chosen, or a group (Şumlama → its works).
  const workId = Number(work);
  const initialWork = catalog.data.find((s) => s.category_id === workId) ?? null;
  const group = initialWork ? null : (categories.find((c) => c.id === workId)?.slug ?? null);
  return (
    <div>
      <PageHeader title={t.tractorJob.orderTitle} />
      {catalog.enabled ? (
        <TractorOrderWizard works={catalog.data} farms={farms} initialWork={initialWork} group={group} />
      ) : (
        <Empty icon="time" title={t.tractorJob.notOpen} />
      )}
    </div>
  );
}
