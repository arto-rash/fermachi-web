import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Stat, ProgressBar, StatusBadge, Avatar, Field } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { listBookings, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime, fmtTime } from "@/lib/format";
import { tService } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function OperatorToday() {
  const [user, t, locale, res] = await Promise.all([
    requireRole("operator"),
    getT(),
    getLocale(),
    listBookings(),
  ]);
  const all = pickArray(res);

  const active = all.find((b) => b.status === "in_progress");
  const next = all
    .filter((b) => b.status === "accepted")
    .sort((a, b) => +new Date(a.scheduled_for) - +new Date(b.scheduled_for))[0];

  const completed = all.filter((b) => b.status === "completed");
  const today = new Date().toISOString().slice(0, 10);
  const todayCompleted = completed.filter((b) => (b.completed_at ?? "").startsWith(today));
  const todayEarnings = todayCompleted.reduce(
    (s, b) => s + Math.round((b.final_price ?? b.quoted_price ?? 0) * 0.15),
    0,
  );
  const lifetimeEarnings = completed.reduce(
    (s, b) => s + Math.round((b.final_price ?? b.quoted_price ?? 0) * 0.15),
    0,
  );
  const currency = all.find((b) => b.currency)?.currency;

  return (
    <div>
      <PageHeader
        title={`${t.operator.today.title}, ${user.name.split(" ")[0]}`}
        subtitle={new Date().toLocaleDateString(locale === "az" ? "az-AZ" : "en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        actions={
          <Link href="/operator/jobs" className="btn btn-outline">
            {t.operator.today.viewQueue}
          </Link>
        }
      />

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Stat
          label={t.operator.today.todaysEarnings}
          value={fmtMoney(todayEarnings, currency, locale)}
          hint={`${todayCompleted.length}`}
        />
        <Stat
          label={t.operator.today.lifetime}
          value={fmtMoney(lifetimeEarnings, currency, locale)}
          hint={`${completed.length}`}
        />
        <Stat
          label={t.operator.today.rating}
          value={`★ ${user.rating_avg.toFixed(1)}`}
          hint={`${user.rating_count ?? 0} ${t.operator.today.reviews}`}
        />
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          {active ? (
            <Card>
              <CardHeader
                title={`${tService(t, active.service?.slug, active.service?.name)} · ${active.farm?.name ?? "—"}`}
                subtitle={active.reference}
                action={<StatusBadge status={active.status} />}
              />
              <div className="p-3">
                <MapView
                  height={280}
                  markers={[
                    { x: 30, y: 38, label: user.name.split(" ")[0], tone: "primary", pulse: true },
                    { x: 65, y: 55, label: active.farm?.name, tone: "accent" },
                  ]}
                  route={{
                    points: [
                      { x: 30, y: 38 },
                      { x: 44, y: 44 },
                      { x: 55, y: 50 },
                      { x: 65, y: 55 },
                    ],
                  }}
                  caption={`${t.operator.today.started} ${fmtDateTime(active.started_at ?? active.scheduled_for, locale)}`}
                />
              </div>
              <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-4 border-t">
                <Field
                  label={t.operator.today.started}
                  value={fmtTime(active.started_at ?? active.scheduled_for, locale)}
                />
                <Field
                  label={t.operator.today.hectares}
                  value={`${active.actual_hectares ?? "—"} / ${active.estimated_hectares ?? "—"}`}
                />
                <Field
                  label={t.operator.today.quoted}
                  value={fmtMoney(active.quoted_price ?? 0, active.currency, locale)}
                />
                <Field
                  label={t.operator.today.tractor}
                  value={
                    active.tractor ? `${active.tractor.make} ${active.tractor.model}` : "—"
                  }
                />
              </div>
              {active.estimated_hectares && active.actual_hectares && (
                <div className="px-5 pb-5">
                  <div className="flex justify-between text-xs text-[var(--muted)] mb-1">
                    <span>{t.common.progress}</span>
                    <span>
                      {Math.round((active.actual_hectares / active.estimated_hectares) * 100)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={(active.actual_hectares / active.estimated_hectares) * 100}
                  />
                </div>
              )}
              <div className="px-5 pb-5">
                <Link href={`/operator/jobs/${active.id}`} className="btn btn-primary w-full">
                  {t.operator.today.openJob}
                </Link>
              </div>
            </Card>
          ) : (
            <Card className="p-12 text-center">
              <div className="text-[var(--muted)] mb-3">{t.operator.today.noActive}</div>
              <Link href="/operator/jobs" className="btn btn-outline">
                {t.operator.today.seeQueue}
              </Link>
            </Card>
          )}

          {next && (
            <Card>
              <CardHeader
                title={t.operator.today.upNext}
                subtitle={fmtDateTime(next.scheduled_for, locale)}
              />
              <div className="p-5 grid sm:grid-cols-2 gap-4">
                <Field
                  label={t.operator.today.service}
                  value={tService(t, next.service?.slug, next.service?.name)}
                />
                <Field
                  label={t.operator.today.hectares}
                  value={next.estimated_hectares ? `${next.estimated_hectares} ${t.common.hectares}` : "—"}
                />
                <Field label={t.operator.today.farm} value={next.farm?.name ?? "—"} />
                <Field
                  label={t.operator.today.tractor}
                  value={next.tractor ? `${next.tractor.make} ${next.tractor.model}` : "—"}
                />
              </div>
              <div className="px-5 pb-5">
                <Link href={`/operator/jobs/${next.id}`} className="btn btn-outline w-full">
                  {t.common.open}
                </Link>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {active?.farmer && (
            <Card>
              <CardHeader title={t.common.customer} />
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={active.farmer.name} color="#1f6b3a" />
                  <div>
                    <div className="font-medium">{active.farmer.name}</div>
                    <div className="text-xs text-[var(--muted)]">{active.farmer.phone ?? "—"}</div>
                  </div>
                </div>
                {active.notes && (
                  <div className="mt-4 p-3 rounded-lg bg-[#fdf6e6] border border-[#f1e0b3] text-xs">
                    <div className="font-semibold mb-1">{t.operator.today.noteFromFarmer}</div>
                    <div className="text-[var(--muted)] whitespace-pre-wrap">{active.notes}</div>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
