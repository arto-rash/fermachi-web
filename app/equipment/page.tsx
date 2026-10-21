import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Badge, Card, CardHeader, Field, Icon } from "@/components/ui";
import { getTractorCatalog, listCategories, listEquipment, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { EquipmentDialog } from "./EquipmentDialog";
import { BecomeOwner } from "./BecomeOwner";
import { roleOf } from "@/lib/role";

export const dynamic = "force-dynamic";

export default async function MyEquipment({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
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
  const role = roleOf(user);
  const equipment = pickArray(res);

  return (
    <div>
      {/* One way to add: the empty card's button, then the header's once there is a list. */}
      <PageHeader
        title={t.farmer.equipment.title}
        actions={equipment.length > 0 ? <EquipmentDialog types={types} functions={functions} works={works} /> : undefined}
      />

      {/* Only owners see jobs: a farmer's or driver's tractors match nothing. */}
      {role !== "owner" && (
        <BecomeOwner
          title={t.simple.notOwner}
          sub={t.simple.notOwnerSub(role === "driver" ? t.simple.roleDriver : t.simple.roleFarmer)}
          action={t.simple.becomeOwner}
        />
      )}

      {equipment.length === 0 ? (
        <Card className="flex flex-col items-center gap-4 px-6 py-10 text-center">
          <span className="tile h-14 w-14">
            <Icon name="tractor" size={28} />
          </span>
          <p className="max-w-[300px] text-[15px] text-[var(--subtle)]">{t.farmer.equipment.noEquipmentBlurb}</p>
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
