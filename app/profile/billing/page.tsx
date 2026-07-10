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
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.admin.payments.tCreated}</th>
                <th className="px-4 py-3 font-medium">{t.admin.payments.tPayment}</th>
                <th className="px-4 py-3 font-medium">{t.admin.payments.tStatus}</th>
                <th className="px-4 py-3 font-medium text-right">{t.admin.payments.tAmount}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-[#f6f8f3]">
                  <td className="px-4 py-3 text-xs">{fmtDateTime(p.created_at, locale)}</td>
                  <td className="px-4 py-3">{chargeLabel(p, t)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {fmtMoney(p.amount, p.currency, locale)}
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-sm text-[var(--muted)]">
                    {t.profile.billingEmpty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
