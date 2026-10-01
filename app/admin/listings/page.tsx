import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { ExportMenu } from "@/components/ExportMenu";
import { Pagination } from "@/components/Pagination";
import { Card } from "@/components/ui";
import { getT } from "@/lib/locale";
import { adminListListings, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE, toPage } from "@/lib/pagination";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected"] as const;
type St = (typeof STATUSES)[number];

export default async function AdminListingsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireRole("admin");
  const { status, page: pageParam } = await searchParams;
  const active: St = (STATUSES as readonly string[]).includes(status ?? "") ? (status as St) : "pending";
  const page = toPage(pageParam);
  const [t, res] = await Promise.all([getT(), adminListListings(active, { page, per_page: PAGE_SIZE })]);
  const listings = pickArray(res);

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

  return (
    <div>
      <PageHeader
        title={t.moderation.title}
        subtitle={active === "pending" ? t.moderation.pendingN(res.meta.total) : undefined}
        actions={<ExportMenu type="listings" filters={{ status: active }} />}
      />

      <div className="mb-4 flex gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/listings?status=${s}`}
            className={`rounded-lg px-3 py-1.5 text-sm ${
              active === s ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "border text-[var(--muted)] hover:bg-[var(--background)]"
            }`}
          >
            {label[s]}
          </Link>
        ))}
      </div>

      <Card>
        {listings.length === 0 ? (
          <div className="p-12 text-center text-[var(--muted)]">{t.moderation.empty}</div>
        ) : (
          <ul className="divide-y">
            {listings.map((l) => {
              const photo = l.photos?.[0] ?? l.photo_url;
              const count = l.photos?.length ?? 0;
              const st = (l.approval_status ?? "pending") as St;
              return (
                <li key={l.id}>
                  <Link href={`/admin/listings/${l.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--background)]">
                    {photo ? (
                      <img src={photo} alt="" className="h-14 w-14 rounded object-cover" />
                    ) : (
                      <div className="h-14 w-14 rounded bg-[var(--border)]" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{l.title}</div>
                      <div className="text-xs text-[var(--muted)]">
                        {l.provider?.name ?? ""}
                        {count > 1 ? ` · ${count} ${t.moderation.photos.toLowerCase()}` : ""}
                      </div>
                    </div>
                    <span className={badgeClass[st] ?? "badge badge-gray"}>{label[st] ?? st}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination
          meta={res.meta}
          basePath="/admin/listings"
          params={{ status: active }}
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}
