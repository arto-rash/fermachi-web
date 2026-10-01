import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Card } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { listBilling } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import type { Dict } from "@/lib/i18n";
import type { Payment } from "@/lib/api-types";

export const dynamic = "force-dynamic";

/** Human label for a charge, mirroring the mobile billing screen (#6). */
function chargeLabel(p: Payment, t: Dict): string {
  if (p.purpose === "listing_premium") return t.profile.chargePremium;
  if (p.purpose === "ai_subscription") return t.profile.chargeAi;
  if (p.purpose && p.purpose.includes("cancel")) return t.profile.chargeCancel;
  if (p.booking_id) return t.profile.chargeBooking;
  return t.profile.chargeOther;
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireUser();
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, locale, res] = await Promise.all([
    getT(),
    getLocale(),
    listBilling({ page, per_page: PAGE_SIZE }),
  ]);
  const payments = res.data;

  return (
    <div>
      <PageHeader title={t.profile.billing} />

      <Card>
        {/* Card rows instead of a data table, so the charge history fits a phone. */}
        {payments.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">
            {t.profile.billingEmpty}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--background)] sm:px-5"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{chargeLabel(p, t)}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {fmtDateTime(p.created_at, locale)}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <div className="font-semibold">{fmtMoney(p.amount, p.currency, locale)}</div>
                  <StatusBadge status={p.status} />
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination
          meta={res.meta}
          basePath="/profile/billing"
          labels={{
            prev: t.pagination.prev,
            next: t.pagination.next,
            summary: t.pagination.summary,
          }}
        />
      </Card>
    </div>
  );
}
