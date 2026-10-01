import { PageHeader } from "@/components/AppShell";
import { ExportMenu } from "@/components/ExportMenu";
import { Pagination } from "@/components/Pagination";
import { Card, Stat, StatusBadge } from "@/components/ui";
import { adminListPayments, adminStats, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { tPaymentMethod } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireRole("admin");
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, locale, res, stats] = await Promise.all([
    getT(),
    getLocale(),
    adminListPayments({ page, per_page: PAGE_SIZE }),
    adminStats().catch(() => null),
  ]);
  const payments = pickArray(res).sort(
    (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
  );

  // Settled + escrow totals come from cached /admin/stats (correct across pages);
  // refunds have no aggregate yet, so that card stays this-page only.
  const total = stats?.payments?.completed_total ?? payments.reduce((s, p) => s + (p.amount ?? 0), 0);
  const held = stats?.payments?.pending_total ?? payments
    .filter((p) => p.status === "held" || p.status === "pending")
    .reduce((s, p) => s + (p.amount ?? 0), 0);
  const refunded = payments
    .filter((p) => p.status === "refunded")
    .reduce((s, p) => s + (p.amount ?? 0), 0);
  const currency = payments.find((p) => p.currency)?.currency;

  return (
    <div>
      <PageHeader
        title={t.admin.payments.title}
        subtitle={t.admin.payments.countN(res.meta.total)}
        actions={<ExportMenu type="payments" />}
      />

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Stat
          label={t.admin.payments.totalProcessed}
          value={fmtMoney(total, currency, locale)}
          hint={t.admin.payments.paymentsN(res.meta.total)}
        />
        <Stat label={t.admin.payments.inEscrow} value={fmtMoney(held, currency, locale)} />
        <Stat label={t.admin.payments.refunded} value={fmtMoney(refunded, currency, locale)} />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.admin.payments.tCreated}</th>
                <th className="px-4 py-3 font-medium">{t.admin.payments.tPayment}</th>
                <th className="px-4 py-3 font-medium">{t.admin.payments.tBooking}</th>
                <th className="px-4 py-3 font-medium">{t.admin.payments.tMethod}</th>
                <th className="px-4 py-3 font-medium">{t.admin.payments.tStatus}</th>
                <th className="px-4 py-3 font-medium text-right">{t.admin.payments.tAmount}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--background)]">
                  <td className="px-4 py-3 text-xs">{fmtDateTime(p.created_at, locale)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.id}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.booking_id}</td>
                  <td className="px-4 py-3 text-xs">{tPaymentMethod(t, p.method)}</td>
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
                  <td colSpan={6} className="p-8 text-center text-sm text-[var(--muted)]">
                    {t.admin.payments.noPayments}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          meta={res.meta}
          basePath="/admin/payments"
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}
