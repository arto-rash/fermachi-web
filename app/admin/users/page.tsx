import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { ExportMenu } from "@/components/ExportMenu";
import { Pagination } from "@/components/Pagination";
import { Card, CardHeader, Avatar, Stat } from "@/components/ui";
import { adminListUsers, adminStats, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDate } from "@/lib/format";
import { tSector } from "@/lib/i18n";
import { SectorIcon } from "@/components/SectorIcon";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { UserRowActions } from "./UserRowActions";

export const dynamic = "force-dynamic";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireRole("admin");
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, locale, res, stats] = await Promise.all([
    getT(),
    getLocale(),
    adminListUsers({ page, per_page: PAGE_SIZE }),
    adminStats().catch(() => null),
  ]);
  const users = pickArray(res);
  // Totals come from the cached /admin/stats aggregate so the cards stay correct
  // on every page; fall back to this-page counts if stats is unavailable.
  const counts = {
    member: stats?.users?.members ?? users.filter((u) => u.roles?.includes("member")).length,
    admin: users.filter((u) => u.roles?.includes("admin")).length,
    suspended: stats?.users?.suspended ?? users.filter((u) => u.is_active === false).length,
  };

  return (
    <div>
      <PageHeader
        title={t.admin.users.title}
        subtitle={t.admin.users.totalN(res.meta.total)}
        actions={<ExportMenu type="users" />}
      />

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Stat label={t.userRole.member} value={counts.member} />
        <Stat label={t.userRole.admin} value={counts.admin} />
        <Stat label={t.admin.users.suspended} value={counts.suspended} />
      </div>

      <Card>
        <CardHeader title={t.admin.users.title} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.admin.users.tUser}</th>
                <th className="px-4 py-3 font-medium">{t.admin.users.tRoles}</th>
                <th className="px-4 py-3 font-medium">{t.admin.users.tSectors}</th>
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
                    <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 group">
                      <Avatar name={u.name} src={u.avatar_url} color="#1f6b3a" />
                      <div>
                        <div className="font-medium group-hover:text-[var(--primary)]">{u.name}</div>
                        <div className="text-xs text-[var(--muted)]">{u.phone ?? u.email ?? "–"}</div>
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {(u.roles ?? []).map((r) => t.userRole[r]).join(", ") || "–"}
                  </td>
                  <td className="px-4 py-3">
                    {u.sectors && u.sectors.length > 0 ? (
                      <div className="flex flex-wrap gap-1 max-w-[220px]">
                        {u.sectors.map((s) => (
                          <span
                            key={s.slug}
                            title={tSector(t, s.slug, s.name)}
                            className="inline-flex items-center gap-1 rounded bg-[#e8f3ea] px-1.5 py-0.5 text-[11px] font-medium text-[var(--primary)]"
                          >
                            <SectorIcon name={s.icon} size={12} />
                            {tSector(t, s.slug, s.name)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--muted)]">–</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {u.region ?? "–"}
                    {u.country ? ` · ${u.country.toUpperCase()}` : ""}
                  </td>
                  <td className="px-4 py-3 text-xs">{fmtDate(u.created_at, locale)}</td>
                  <td className="px-4 py-3">
                    {u.deleted_at ? (
                      <span className="badge badge-gray">{t.admin.users.deleted}</span>
                    ) : u.is_active ? (
                      <span className="badge badge-green">{t.admin.users.active}</span>
                    ) : (
                      <span className="badge badge-red">{t.admin.users.suspended}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <UserRowActions
                      userId={u.id}
                      active={Boolean(u.is_active)}
                      deleted={Boolean(u.deleted_at)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          meta={res.meta}
          basePath="/admin/users"
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}
