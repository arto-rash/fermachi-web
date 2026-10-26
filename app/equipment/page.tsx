import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Badge, Card, Icon } from "@/components/ui";
import { tService } from "@/lib/i18n";
import { getCrew, getTractorCatalog, listCategories, listEquipment, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { EquipmentDialog } from "./EquipmentDialog";
import { BecomeOwner } from "./BecomeOwner";
import { roleOf } from "@/lib/role";
import { EquipmentApprovalBadge } from "@/components/EquipmentApproval";
import { AssignOperator, CrewCard, LeaveTractor } from "./CrewCard";

export const dynamic = "force-dynamic";

export default async function MyEquipment({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  // A company owner manages its drivers here (Şirkət operatorları).
  const isCompany = !!user.is_tractor_owner && user.owner_status === "approved" && user.owner_profile?.kind === "company";
  const [t, res, types, functions, catalog, crew] = await Promise.all([
    getT(),
    listEquipment({ page, per_page: PAGE_SIZE }),
    listCategories("rental"),
    listCategories("service"),
    getTractorCatalog().catch(() => null),
    isCompany ? getCrew().catch(() => null) : Promise.resolve(null),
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

      {/* Only the tractor side sees jobs: a farmer's tractors match nothing. */}
      {role !== "owner" && (
        <BecomeOwner
          title={t.simple.notOwner}
          sub={t.simple.notOwnerSub(t.simple.roleFarmer)}
          action={t.simple.becomeOwner}
        />
      )}

      {crew && <CrewCard crew={crew} />}

      {equipment.length === 0 ? (
        <Card className="flex flex-col items-center gap-4 px-6 py-10 text-center">
          <span className="tile h-14 w-14">
            <Icon name="tractor" size={28} />
          </span>
          <p className="max-w-[300px] text-[15px] text-[var(--subtle)]">{t.farmer.equipment.noEquipmentBlurb}</p>
          <EquipmentDialog types={types} functions={functions} works={works} />
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {equipment.map((e) => {
            // A company's tractor I drive: no edit, no approval hints, just "Tərk et".
            const mine = e.is_mine !== false;
            const tractor = e.type_slug === "tractor";
            const check = mine && tractor;
            return (
            // The app's card: the name with its icon, the type and the works it
            // does; "Redaktə et" stays a visible button (clearer than a chevron).
            <Card key={e.id} className="space-y-2.5 p-4">
              <div className="flex items-start gap-3">
                <Icon name="tractor" size={20} className="mt-1 shrink-0 text-[var(--primary)]" />
                <div className="min-w-0 flex-1">
                  <div className="text-[17px] font-extrabold leading-snug">{e.name}</div>
                  {e.serial_number && <div className="text-[13px] text-[var(--muted)]">#{e.serial_number}</div>}
                </div>
                {mine ? (
                  <EquipmentDialog types={types} functions={functions} works={works} equipment={e} compact />
                ) : (
                  <LeaveTractor id={e.id} />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="green">{e.type_name}</Badge>
                {!mine && e.owner && <Badge tone="blue">{t.crew.company(e.owner.name)}</Badge>}
                {check && <EquipmentApprovalBadge status={e.approval_status} t={t} />}
                <span className="text-sm text-[var(--muted)]">
                  {e.functions.length ? e.functions.map((f) => tService(t, f.slug, f.name)).join(", ") : t.farmer.equipment.none}
                </span>
              </div>
              {/* The admin's check: why it was turned down, or that it is waiting. */}
              {check && e.approval_status === "rejected" && e.approval_reason && (
                <p className="text-sm text-[var(--danger)]">{t.tractorCheck.rejectedReason(e.approval_reason)}</p>
              )}
              {check && e.approval_status !== "approved" && e.has_texpasport === false && (
                <p className="text-sm font-semibold text-[var(--amber)]">{t.tractorCheck.addTexpasport}</p>
              )}
              {check && e.approval_status === "pending" && e.has_texpasport !== false && (
                <p className="text-sm text-[var(--muted)]">{t.tractorCheck.savedHint}</p>
              )}
              {/* Who drives it, and a quick way to add a driver for it. */}
              {crew && check && (
                <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-[var(--border)] pt-1.5">
                  <span className="min-w-0 text-sm text-[var(--subtle)]">
                    {e.operators?.length ? t.crew.operators(e.operators.map((o) => o.name).join(", ")) : t.crew.noOperator}
                  </span>
                  <AssignOperator tractorId={e.id} tractors={crew.tractors} />
                </div>
              )}
            </Card>
            );
          })}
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
