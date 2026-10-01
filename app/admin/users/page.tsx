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

export default async function AdminUsers({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  await requireRole("admin");
  const { page: pageParam, status: statusParam } = await searchParams;
  const page = toPage(pageParam);
  // Live accounts by default: a list that mixed them with suspended and deleted
  // ones made every count on the page meaningless.
  const status = statusParam === "inactive" ? "inactive" : "active";
  const [t, locale, res, stats] = await Promise.all([
    getT(),
    getLocale(),
    adminListUsers({ page, per_page: PAGE_SIZE, status }),
    adminStats().catch(() => null),
  ]);
  const users = pickArray(res);
  // Totals come from the cached /admin/stats aggregate so the cards stay correct
  // on every page; fall back to this-page counts if stats is unavailable.
  // Every figure comes from the whole table via /admin/stats, never from the
  // rows on screen: deriving the admin count from the current page showed 0
  // admins as soon as you opened the Inactive tab.
  const counts = {
    member: stats?.users?.members ?? 0,
    admin: stats?.users?.admins ?? 0,
    suspended: stats?.users?.suspended ?? 0,
  };

  // Both tabs carry their count, so the pair always adds up on screen.
  const activeCount = (stats?.users?.members ?? 0) + (stats?.users?.admins ?? 0);
  const TABS = [
    { key: "active", label: t.admin.users.tabActive, count: activeCount },
    { key: "inactive", label: t.admin.users.tabInactive, count: stats?.users?.inactive },
  ] as const;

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
        <div className="flex gap-2 px-5 pb-1 pt-1">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={`/admin/users?status=${tab.key}`}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                status === tab.key
                  ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]"
                  : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--border-soft)]"
              }`}
            >
              {tab.label}
              {tab.count != null ? ` (${tab.count})` : ""}
            </Link>
          ))}
        </div>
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
                <tr key={u.id} className="hover:bg-[var(--background)]">
                  <td className="px-4 py-3">
                    <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 group">
                      <Avatar name={u.name} src={u.avatar_url} color="#1f6b3a" />
                      <div>
                        <div className="font-medium group-hover:text-[var(--primary)]">{u.name}</div>
                        {/* Deleting an account scrubs the name, email and phone
                            before soft-deleting the row, so there is no contact
                            detail left to print. The id and the date it went are
                            what remain, and they are what an admin needs to tie
                            a payment back to a row. */}
                        <div className="text-xs text-[var(--muted)]">
                          {u.deleted_at
                            ? `#${u.id} · ${t.admin.users.deletedOn(fmtDate(u.deleted_at, locale))}`
                            : (u.phone ?? u.email ?? "–")}
                        </div>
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
                            className="inline-flex items-center gap-1 rounded bg-[var(--primary-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--primary)]"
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
          params={{ status }}
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}
