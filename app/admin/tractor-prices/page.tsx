import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { requireRole } from "@/lib/session";
import { adminTractorServices } from "@/lib/services";
import { TractorPriceEditor } from "./TractorPriceEditor";

export const dynamic = "force-dynamic";

/** The 16 tractor works' typical prices, fuel use and operator pay, and the fuel price. */
export default async function AdminTractorPricesPage() {
  await requireRole("admin");
  const [t, res] = await Promise.all([getT(), adminTractorServices()]);
  return (
    <div>
      <PageHeader title={t.adminTractor.pricesTitle} subtitle={t.adminTractor.pricesHint} />
      <TractorPriceEditor services={res.data} fuelPrice={res.fuel_price_per_l} />
    </div>
  );
}
