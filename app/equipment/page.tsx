import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Badge, Card, CardHeader, Field } from "@/components/ui";
import { getTractorCatalog, listCategories, listEquipment, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { EquipmentDialog } from "./EquipmentDialog";

export const dynamic = "force-dynamic";

export default async function MyEquipment({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireUser();
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, res, types, functions, catalog] = await Promise.all([
    getT(),
    listEquipment({ page, per_page: PAGE_SIZE }),
    listCategories("rental"),
    listCategories("service"),
    getTractorCatalog().catch(() => null),
  ]);
  const works = catalog?.data ?? [];
  const equipment = pickArray(res);

  return (
    <div>
      <PageHeader
        title={t.farmer.equipment.title}
        subtitle={t.farmer.equipment.subtitle}
        actions={<EquipmentDialog types={types} functions={functions} works={works} />}
      />

      {equipment.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-sm text-[var(--muted)] mb-4">{t.farmer.equipment.noEquipmentBlurb}</p>
          <EquipmentDialog types={types} functions={functions} works={works} />
        </Card>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {equipment.map((e) => (
            <Card key={e.id}>
              <CardHeader
                title={e.name}
                subtitle={e.serial_number ? `#${e.serial_number}` : undefined}
                action={
                  <div className="flex items-center gap-2">
                    <Badge tone="green">{e.type_name}</Badge>
                    <EquipmentDialog types={types} functions={functions} works={works} equipment={e} compact />
                  </div>
                }
              />
              <div className="p-5 space-y-3 border-t">
                <Field
                  label={t.farmer.equipment.functionsLabel}
                  value={
                    e.functions.length
                      ? e.functions.map((f) => f.name).join(", ")
                      : t.farmer.equipment.none
                  }
                />
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--muted)]">{t.farmer.equipment.trackingLabel}</span>
                  <span className="badge badge-amber">{t.farmer.equipment.trackingComingSoon}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        meta={res.meta}
        basePath="/equipment"
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}
