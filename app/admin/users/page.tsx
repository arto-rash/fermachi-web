import { PageHeader } from "@/components/AppShell";
import { ExportMenu } from "@/components/ExportMenu";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { FilterPills } from "@/components/admin/FilterPills";
import { SearchBox } from "@/components/admin/SearchBox";
import { Avatar, Stat } from "@/components/ui";
import type { User } from "@/lib/api-types";
import { adminListUsers, adminStats, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDate } from "@/lib/format";
import { tSector } from "@/lib/i18n";
import { SectorIcon } from "@/components/SectorIcon";
import { PAGE_SIZE, param, toPage } from "@/lib/pagination";
import { UserRowActions } from "./UserRowActions";

export const dynamic = "force-dynamic";

export default async function AdminUsers({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; q?: string; sort?: string; dir?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const page = toPage(sp.page);
  // Live accounts by default: a list that mixed them with suspended and deleted
  // ones made every count on the page meaningless.
  const status = sp.status === "inactive" || sp.status === "test" ? sp.status : "active";
  const q = param(sp.q);
  const sort = sp.sort === "name" || sp.sort === "created_at" ? sp.sort : undefined;
  const dir = sp.dir === "asc" ? "asc" : undefined;
  const [t, locale, res, stats] = await Promise.all([
    getT(),
    getLocale(),
    adminListUsers({ page, per_page: PAGE_SIZE, status, q, sort, dir }),
    adminStats().catch(() => null),
  ]);
  const users = pickArray(res);
  // Every figure comes from the whole table via /admin/stats, never from the
  // rows on screen: deriving the admin count from the current page showed 0
  // admins as soon as you opened the Inactive tab.
  const counts = {
    member: stats?.users?.members ?? 0,
    admin: stats?.users?.admins ?? 0,
    suspended: stats?.users?.suspended ?? 0,
  };
  const activeCount = counts.member + counts.admin;
  const params = { status: status === "active" ? undefined : status, q, sort, dir };
  const u = t.admin.users;

  const columns: Column<User>[] = [
    {
      key: "user",
      header: u.tUser,
      sort: "name",
      cell: (row) => (
        <span className="flex items-center gap-3">
          <Avatar name={row.name} src={row.avatar_url} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{row.name}</span>
            {/* Deleting an account scrubs the name, email and phone before
                soft-deleting the row, so the id and the date it went are what
                remain: what an admin needs to tie a payment back to a row. */}
            <span className="block truncate text-xs text-[var(--muted)]">
              {row.deleted_at ? `#${row.id} · ${u.deletedOn(fmtDate(row.deleted_at, locale))}` : (row.phone ?? row.email ?? "–")}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: "roles",
      header: u.tRoles,
      hideOnPhone: true,
      cell: (row) => <span className="text-xs">{(row.roles ?? []).map((r) => t.userRole[r]).join(", ") || "–"}</span>,
    },
    {
      key: "sectors",
      header: u.tSectors,
      hideOnPhone: true,
      cell: (row) =>
        row.sectors && row.sectors.length > 0 ? (
          <span className="flex max-w-[220px] flex-wrap gap-1">
            {row.sectors.map((s) => (
              <span
                key={s.slug}
                title={tSector(t, s.slug, s.name)}
                className="inline-flex items-center gap-1 rounded bg-[var(--primary-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--primary)]"
              >
                <SectorIcon name={s.icon} size={12} />
                {tSector(t, s.slug, s.name)}
              </span>
            ))}
          </span>
        ) : (
          <span className="text-xs text-[var(--muted)]">–</span>
        ),
    },
    {
      key: "region",
      header: u.tRegion,
      cell: (row) => (
        <span className="text-xs">
          {row.region_label ?? row.region ?? "–"}
          {row.country ? ` · ${row.country.toUpperCase()}` : ""}
        </span>
      ),
    },
    { key: "joined", header: u.tJoined, sort: "created_at", cell: (row) => <span className="text-xs">{fmtDate(row.created_at, locale)}</span> },
    {
      key: "status",
      header: u.tStatus,
      cell: (row) =>
        row.deleted_at ? (
          <span className="badge badge-gray">{u.deleted}</span>
        ) : row.is_active ? (
          <span className="badge badge-green">{u.active}</span>
        ) : (
          <span className="badge badge-red">{u.suspended}</span>
        ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      interactive: true,
      cell: (row) => <UserRowActions userId={row.id} active={Boolean(row.is_active)} deleted={Boolean(row.deleted_at)} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title={u.title}
        subtitle={u.totalN(res.meta.total)}
        actions={<ExportMenu type="users" filters={{ status, q }} />}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat label={t.userRole.member} value={counts.member} />
        <Stat label={t.userRole.admin} value={counts.admin} />
        <Stat label={u.suspended} value={counts.suspended} />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBox placeholder={t.admin.table.searchUsers} clearLabel={t.admin.table.clear} />
        <FilterPills
          name="status"
          value={status}
          basePath="/admin/users"
          params={params}
          options={[
            { value: "active", label: u.tabActive, count: activeCount },
            { value: "inactive", label: u.tabInactive, count: stats?.users?.inactive },
            { value: "test", label: u.tabTest, count: stats?.users?.test },
          ]}
        />
      </div>

      <DataTable
        columns={columns}
        rows={users}
        rowKey={(row) => row.id}
        rowHref={(row) => `/admin/users/${row.id}`}
        meta={res.meta}
        basePath="/admin/users"
        params={params}
        empty={q ? t.admin.table.noResults : u.totalN(0)}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}
