import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, StatusBadge } from "@/components/ui";
import { listBookings, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function OperatorJobs() {
  await requireRole("operator");
  const [t, locale, res] = await Promise.all([getT(), getLocale(), listBookings()]);
  const jobs = pickArray(res).sort(
    (a, b) => +new Date(a.scheduled_for) - +new Date(b.scheduled_for),
  );

  return (
    <div>
      <PageHeader title={t.operator.queue.title} subtitle={t.operator.queue.assignedN(jobs.length)} />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.operator.queue.tWhen}</th>
                <th className="px-4 py-3 font-medium">{t.operator.queue.tService}</th>
                <th className="px-4 py-3 font-medium">{t.operator.queue.tFieldFarmer}</th>
                <th className="px-4 py-3 font-medium">{t.operator.queue.tTractor}</th>
                <th className="px-4 py-3 font-medium text-right">{t.operator.queue.tHectares}</th>
                <th className="px-4 py-3 font-medium">{t.operator.queue.tStatus}</th>
                <th className="px-4 py-3 font-medium text-right">{t.operator.queue.tShare}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {jobs.map((b) => (
                <tr key={b.id} className="hover:bg-[#f6f8f3]">
                  <td className="px-4 py-3 text-xs">{fmtDateTime(b.scheduled_for, locale)}</td>
                  <td className="px-4 py-3 font-medium">
                    {tService(t, b.service?.slug, b.service?.name)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{b.farm?.name ?? "—"}</div>
                    <div className="text-xs text-[var(--muted)]">{b.farmer.name}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {b.tractor ? `${b.tractor.make} ${b.tractor.model}` : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">{b.estimated_hectares ?? "—"}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {fmtMoney(
                      Math.round((b.final_price ?? b.quoted_price ?? 0) * 0.15),
                      b.currency,
                      locale,
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/operator/jobs/${b.id}`}
                      className="text-[var(--primary)] font-medium text-sm"
                    >
                      {t.common.open} →
                    </Link>
                  </td>
                </tr>
              ))}
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-sm text-[var(--muted)]">
                    {t.operator.queue.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
