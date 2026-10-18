import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { ExportMenu } from "@/components/ExportMenu";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { FilterPills } from "@/components/admin/FilterPills";
import { SearchBox } from "@/components/admin/SearchBox";
import { Icon } from "@/components/ui";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, relative } from "@/lib/format";
import { adminInboxCounts, adminListListings, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE, param, toPage } from "@/lib/pagination";
import type { Listing } from "@/lib/api-types";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected"] as const;
type St = (typeof STATUSES)[number];
const TYPES = ["all", "rental", "service", "goods", "auction"] as const;

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string; q?: string; type?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const active: St = (STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as St) : "pending";
  const kind = (TYPES as readonly string[]).includes(sp.type ?? "") ? (sp.type as string) : "all";
  const page = toPage(sp.page);
  const q = param(sp.q);
  // A lot is a sale mode, not a listing type, but to an admin it's a kind of thing.
  const typeFilter = kind === "auction" ? { sale_mode: "auction" } : kind === "all" ? {} : { type: kind, sale_mode: "fixed" };
  const [t, locale, res, inbox] = await Promise.all([
    getT(),
    getLocale(),
    adminListListings(active, { page, per_page: PAGE_SIZE, q, ...typeFilter }),
    adminInboxCounts().catch(() => null),
  ]);
  const listings = pickArray(res);
  const params = { status: active === "pending" ? undefined : active, q, type: kind === "all" ? undefined : kind };

  const label: Record<St, string> = {
    pending: t.moderation.statusPending,
    approved: t.moderation.statusApproved,
    rejected: t.moderation.statusRejected,
  };
  const badgeClass: Record<St, string> = {
    pending: "badge badge-amber",
    approved: "badge badge-green",
    rejected: "badge badge-red",
  };

  const columns: Column<Listing>[] = [
    {
      key: "listing",
      header: t.moderation.tListing,
      cell: (l) => {
        const photo = l.photos?.[0] ?? l.photo_url;
        return (
          <span className="flex items-center gap-3">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
            ) : (
              <span className="h-12 w-12 shrink-0 rounded-lg bg-[var(--border-soft)]" />
            )}
            <span className="min-w-0">
              <span className="block truncate font-medium">{l.title}</span>
              {/* What it is and what it costs. */}
              <span className="block truncate text-xs text-[var(--muted)]">
                {[
                  l.sale_mode === "auction" ? t.nav.auctions : t.listingType[l.type],
                  l.category?.name,
                  l.price != null ? fmtMoney(l.price, l.currency, locale) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
          </span>
        );
      },
    },
    { key: "seller", header: t.moderation.tProvider, cell: (l) => <span className="text-xs">{l.provider?.name ?? "–"}</span> },
    {
      key: "waiting",
      header: t.admin.table.submitted,
      hideOnPhone: active !== "pending",
      cell: (l) => <span className="text-xs text-[var(--muted)]">{relative(l.submitted_at ?? l.created_at, locale)}</span>,
    },
    {
      key: "status",
      header: t.admin.users.tStatus,
      cell: (l) => {
        const st = (l.approval_status ?? "pending") as St;
        return <span className={badgeClass[st] ?? "badge badge-gray"}>{label[st] ?? st}</span>;
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title={t.nav.adminListings}
        subtitle={active === "pending" ? t.moderation.pendingN(res.meta.total) : undefined}
        actions={
          <>
            <ExportMenu type="listings" filters={{ status: active, q }} />
            <Link href="/admin/listings/new" className="btn btn-primary btn-sm">
              <Icon name="plus" size={16} />
              {t.nav.addListing}
            </Link>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <SearchBox placeholder={t.admin.table.searchListings} clearLabel={t.admin.table.clear} />
        <FilterPills
          name="status"
          value={active}
          basePath="/admin/listings"
          params={params}
          options={STATUSES.map((s) => ({ value: s, label: label[s], count: s === "pending" ? inbox?.listings_pending : undefined }))}
        />
        <FilterPills
          name="type"
          value={kind}
          basePath="/admin/listings"
          params={params}
          options={TYPES.map((k) => ({
            value: k,
            label: k === "all" ? t.admin.table.all : k === "auction" ? t.nav.auctions : t.listingType[k],
          }))}
        />
      </div>

      <DataTable
        columns={columns}
        rows={listings}
        rowKey={(l) => l.id}
        rowHref={(l) => `/admin/listings/${l.id}`}
        meta={res.meta}
        basePath="/admin/listings"
        params={params}
        empty={q || kind !== "all" ? t.admin.table.noResults : t.moderation.empty}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}
