import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Field, Badge } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { listFarms, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDate } from "@/lib/format";
import { AddFarmDialog } from "./AddFarmDialog";

export const dynamic = "force-dynamic";

export default async function MyFarms() {
  await requireRole("farmer");
  const [t, locale, res] = await Promise.all([getT(), getLocale(), listFarms()]);
  const farms = pickArray(res);

  return (
    <div>
      <PageHeader
        title={t.farmer.farms.title}
        subtitle={
          farms.length
            ? t.farmer.farms.countSummary(
                farms.length,
                farms.reduce((s, f) => s + f.size_hectares, 0).toFixed(1),
              )
            : t.farmer.dashboard.noFarmsCta
        }
        actions={<AddFarmDialog />}
      />

      {farms.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-sm text-[var(--muted)] mb-4">{t.farmer.farms.noFarmsBlurb}</p>
          <AddFarmDialog />
        </Card>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {farms.map((f) => (
            <Card key={f.id}>
              <CardHeader
                title={f.name}
                subtitle={`${f.size_hectares} ${t.common.hectares} · ${f.primary_crop ?? "—"}`}
                action={f.soil_type ? <Badge tone="gray">{f.soil_type}</Badge> : undefined}
              />
              <div className="p-3">
                <MapView
                  height={180}
                  markers={[{ x: 50, y: 50, label: `${f.size_hectares} ${t.common.hectares}`, tone: "primary" }]}
                  caption={`lat ${f.latitude}, lng ${f.longitude}`}
                />
              </div>
              <div className="p-5 grid grid-cols-2 gap-4 border-t">
                <Field label={t.farmer.farms.regionLabel} value={f.region ?? "—"} />
                <Field label={t.farmer.farms.countryLabel} value={(f.country ?? "—").toUpperCase()} />
                <Field label={t.farmer.farms.primaryCrop} value={f.primary_crop ?? "—"} />
                <Field label={t.farmer.farms.createdAt} value={fmtDate(f.created_at, locale)} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
