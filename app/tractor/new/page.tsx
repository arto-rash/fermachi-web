import { redirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { getTractorCatalog, listCategories, listFarms, pickArray } from "@/lib/services";
import { getT } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { TractorOrderWizard } from "./TractorOrderWizard";

export const dynamic = "force-dynamic";

/** Fermer → "Traktor çağır": one work, one farm, a date window, on one screen. */
export default async function TractorOrderPage({ searchParams }: { searchParams: Promise<{ work?: string; service?: string; farm?: string; ha?: string; from?: string; to?: string }> }) {
  const user = await requireUser();
  if (user.roles.includes("admin")) redirect("/admin"); // MARKET (disabled): was "/bazar"
  const [t, catalog, farms, categories, { work, service, farm, ha, from, to }] = await Promise.all([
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
        <TractorOrderWizard
          works={catalog.data}
          farms={farms}
          initialWork={initialWork}
          group={group}
          prefill={farm || ha || from ? { farmId: farm === "none" ? null : farm ? Number(farm) : undefined, ha: ha ?? null, from: isDay(from) ? from : null, to: isDay(to) ? to : null } : null}
        />
      ) : (
        <Empty icon="time" title={t.tractorJob.notOpen} />
      )}
    </div>
  );
}

/** A YYYY-MM-DD date from the URL, or nothing. */
function isDay(v: string | undefined): v is string {
  return !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
}
