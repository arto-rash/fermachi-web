import { redirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { getTractorCatalog, listCategories, listFarms, pickArray } from "@/lib/services";
import { getT } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { TractorOrderWizard } from "./TractorOrderWizard";

export const dynamic = "force-dynamic";

/** Fermer → "Traktor çağır": one work, one farm, a date window, on one screen. */
export default async function TractorOrderPage({ searchParams }: { searchParams: Promise<{ work?: string; service?: string }> }) {
  const user = await requireUser();
  if (user.roles.includes("admin")) redirect("/admin"); // MARKET (disabled): was "/bazar"
  const [t, catalog, farms, categories, { work, service }] = await Promise.all([
    getT(),
    getTractorCatalog(),
    listFarms().then(pickArray),
    listCategories(),
    searchParams,
  ]);
  // Arriving from the request form (?work=<category id>: one work, or a group
  // such as Şumlama) or a season card on Əsas (?service=<slug>).
  const workId = Number(work);
  const initialWork = catalog.data.find((s) => s.category_id === workId || (!!service && s.slug === service)) ?? null;
  const group = initialWork ? null : (categories.find((c) => c.id === workId)?.slug ?? null);
  return (
    <div>
      <PageHeader title={t.simple.callTractor} />
      {catalog.enabled ? (
        <TractorOrderWizard works={catalog.data} farms={farms} initialWork={initialWork} group={group} />
      ) : (
        <Empty icon="time" title={t.tractorJob.notOpen} />
      )}
    </div>
  );
}
