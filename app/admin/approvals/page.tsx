import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { FilterPills } from "@/components/admin/FilterPills";
import { getT } from "@/lib/locale";
import { requireRole } from "@/lib/session";
import { adminTractorApprovals } from "@/lib/services";
import { TractorAccountCard } from "./TractorAccountCard";

export const dynamic = "force-dynamic";

/** Owners (company + VÖEN), operators (licence) and tractors (texpasport) waiting for review, longest-waiting first. */
export default async function AdminApprovalsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireRole("admin");
  const { type } = await searchParams;
  const side = type === "owner" || type === "operator" || type === "tractor" ? type : undefined;
  const [t, res] = await Promise.all([getT(), adminTractorApprovals(side)]);
  const a = t.adminTractor;

  return (
    <div className="space-y-4">
      <PageHeader title={a.approvalsTitle} />
      <FilterPills
        name="type"
        basePath="/admin/approvals"
        params={{ type: side }}
        value={side ?? ""}
        options={[
          { value: "", label: t.tractorJob.roleAll },
          { value: "owner", label: a.owner },
          { value: "operator", label: a.operator },
          { value: "tractor", label: t.tractorJob.tractor },
        ]}
      />
      {res.data.length === 0 ? (
        <Empty icon="checkCircle" title={a.approvalsEmpty} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {res.data.map((acc) => (
            <TractorAccountCard key={acc.user.id} account={acc} />
          ))}
        </div>
      )}
    </div>
  );
}
