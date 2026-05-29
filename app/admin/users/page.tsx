import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Avatar, Stat } from "@/components/ui";
import { adminListUsers, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDate } from "@/lib/format";
import { UserRowActions } from "./UserRowActions";

export const dynamic = "force-dynamic";

export default async function AdminUsers() {
  await requireRole("admin");
  const [t, locale, res] = await Promise.all([getT(), getLocale(), adminListUsers()]);
  const users = pickArray(res);
  const counts = {
    farmer: users.filter((u) => u.roles?.includes("farmer")).length,
    owner: users.filter((u) => u.roles?.includes("owner")).length,
    operator: users.filter((u) => u.roles?.includes("operator")).length,
    admin: users.filter((u) => u.roles?.includes("admin")).length,
  };

  return (
    <div>
      <PageHeader title={t.admin.users.title} subtitle={t.admin.users.totalN(users.length)} />

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <Stat label={t.role.farmer} value={counts.farmer} />
        <Stat label={t.role.owner} value={counts.owner} />
        <Stat label={t.role.operator} value={counts.operator} />
        <Stat label={t.role.admin} value={counts.admin} />
      </div>

      <Card>
        <CardHeader title={t.admin.users.title} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.admin.users.tUser}</th>
                <th className="px-4 py-3 font-medium">{t.admin.users.tRoles}</th>
                <th className="px-4 py-3 font-medium">{t.admin.users.tRegion}</th>
                <th className="px-4 py-3 font-medium">{t.admin.users.tJoined}</th>
                <th className="px-4 py-3 font-medium">{t.admin.users.tStatus}</th>
                <th className="px-4 py-3 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#f6f8f3]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} color="#1f6b3a" />
                      <div>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-[var(--muted)]">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {(u.roles ?? []).map((r) => t.role[r]).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {u.region ?? "—"}
                    {u.country ? ` · ${u.country.toUpperCase()}` : ""}
                  </td>
                  <td className="px-4 py-3 text-xs">{fmtDate(u.created_at, locale)}</td>
                  <td className="px-4 py-3">
                    {u.is_active ? (
                      <span className="badge badge-green">{t.admin.users.active}</span>
                    ) : (
                      <span className="badge badge-red">{t.admin.users.suspended}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <UserRowActions userId={u.id} active={Boolean(u.is_active)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
