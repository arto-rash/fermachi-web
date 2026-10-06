import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { OverviewCharts } from "@/components/admin/OverviewCharts";
import { BarChart } from "@/components/Chart";
import { CollapsibleCard } from "@/components/CollapsibleCard";
import { DateRangePicker } from "@/components/DateRangePicker";
import { DonutChart, type DonutSegment } from "@/components/DonutChart";
import { ExportMenu } from "@/components/ExportMenu";
import { Pagination } from "@/components/Pagination";
import { Card, Chevron } from "@/components/ui";
import { getLocale, getT } from "@/lib/locale";
import { adminStats, adminTraffic, adminListingStats, adminVisitors, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
// Intl's `az` month data is incomplete; use the repo's tables everywhere.
import { fmtDateTime, fmtMonthYear, MONTHS_SHORT_TABLE } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const GRANULARITIES = ["hour", "day", "week", "month", "year"] as const;
type Granularity = (typeof GRANULARITIES)[number];
const SORTS = ["views", "orders", "conversion"] as const;
type Sort = (typeof SORTS)[number];
/** Rolling windows for the listing table (days; 0 = all time). */
const WINDOWS = [0, 30, 7] as const;

// Fixed color per platform (identity follows the entity, never the rank).
// Palette validated for colorblind safety against the light card surface.
const PLATFORM_ORDER = ["web", "lp", "mobile", "unknown"] as const;
const PLATFORM_COLORS: Record<string, string> = {
  web: "#1f6b3a",
  lp: "#b7791f",
  mobile: "#2f5fa0",
  unknown: "#a13656",
};

function bucketLabel(bucket: string, g: Granularity, locale: Locale): string {
  const d = new Date(bucket);
  if (g === "hour") return bucket.slice(11, 16);
  if (g === "month") return MONTHS_SHORT_TABLE[locale][d.getMonth()];
  if (g === "year") return String(d.getFullYear());
  return `${d.getDate()}.${d.getMonth() + 1}`;
}

/** Human name of the charted period, e.g. "iyul 2026" or "5 may – 26 iyul". */
function periodLabel(
  period: { start: string; end: string; custom?: boolean },
  g: Granularity,
  locale: Locale,
): string {
  const s = new Date(`${period.start}T00:00:00`);
  const e = new Date(`${period.end}T00:00:00`);
  const short = (d: Date, withYear = false) =>
    `${d.getDate()} ${MONTHS_SHORT_TABLE[locale][d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ""}`;
  const range = `${short(s)} – ${short(e, true)}`;
  if (period.custom) return period.start === period.end ? short(s, true) : range;
  if (g === "hour") return short(s, true);
  if (g === "day") return fmtMonthYear(s, locale);
  if (g === "week") return range;
  if (g === "month") return String(s.getFullYear());
  return `${s.getFullYear()}–${e.getFullYear()}`;
}

/** Compact dwell, e.g. "45s" or "3d 20s" (minutes/seconds, never hours here). */
function fmtDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m}d ${s}s` : `${m}d`;
}

/** +12% / −8% growth chip vs the equally-sized previous period. */
function Delta({ cur, prev, title }: { cur: number; prev: number; title: string }) {
  if (prev === 0) return null; // no baseline to compare against
  const pct = Math.round(((cur - prev) / prev) * 100);
  const cls =
    pct > 0
      ? "bg-[var(--primary-soft)] text-[var(--primary)]"
      : pct < 0
        ? "bg-[var(--danger-soft)] text-[var(--danger)]"
        : "bg-[var(--border-soft)] text-[var(--muted)]";
  return (
    <span title={title} className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${cls}`}>
      {pct > 0 ? "+" : ""}
      {pct}%
    </span>
  );
}

export default async function AdminStatsPage({
  searchParams,
}: {
  searchParams: Promise<{
    granularity?: string;
    date?: string;
    from?: string;
    to?: string;
    sort?: string;
    days?: string;
    page?: string;
    vpage?: string;
  }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const isYmd = (v?: string) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? "");
  const from = isYmd(sp.from) ? sp.from : undefined;
  const to = isYmd(sp.to) ? sp.to : undefined;
  const custom = !!(from && to);
  const granularity: Granularity = (GRANULARITIES as readonly string[]).includes(sp.granularity ?? "")
    ? (sp.granularity as Granularity)
    : "day";
  const date = isYmd(sp.date) ? sp.date : undefined;
  const sort: Sort = (SORTS as readonly string[]).includes(sp.sort ?? "") ? (sp.sort as Sort) : "views";
  const days = sp.days && WINDOWS.some((w) => w > 0 && String(w) === sp.days) ? Number(sp.days) : 0;
  const page = toPage(sp.page);
  const vpage = toPage(sp.vpage);

  const [t, locale, traffic, listings, visitors, overview] = await Promise.all([
    getT(),
    getLocale(),
    // A custom range drives its own bucketing; the granularity pills only
    // apply to the preset (navigable) periods.
    (custom ? adminTraffic(undefined, undefined, from, to) : adminTraffic(granularity, date)).catch(() => null),
    adminListingStats({ sort, days: days || undefined, page, per_page: PAGE_SIZE }).catch(() => null),
    // The log follows the date filter when one is set, so the table always
    // explains the numbers above it.
    adminVisitors({ from, to, page: vpage, per_page: PAGE_SIZE }).catch(() => null),
    adminStats().catch(() => null),
  ]);
  const s = t.admin.stats;
  const rows = listings ? pickArray(listings) : [];
  const visitorRows = visitors ? pickArray(visitors) : [];

  // Keep axis labels readable (at most ~8); every bar still names its exact
  // bucket + value in the hover tooltip.
  const series = traffic?.series ?? [];
  const step = Math.max(1, Math.ceil(series.length / 8));
  // A custom range picks its own bucket size server-side.
  const grain = traffic?.granularity ?? granularity;
  const bars = series.map((b, i) => ({
    label: i % step === 0 ? bucketLabel(b.bucket, grain, locale) : "",
    title: bucketLabel(b.bucket, grain, locale),
    value: b.visits,
  }));
  const viewBars = series.map((b, i) => ({
    label: i % step === 0 ? bucketLabel(b.bucket, grain, locale) : "",
    title: bucketLabel(b.bucket, grain, locale),
    value: b.listing_views,
  }));

  const gLabel: Record<Granularity, string> = {
    hour: s.gHour,
    day: s.gDay,
    week: s.gWeek,
    month: s.gMonth,
    year: s.gYear,
  };
  const platformLabel: Record<string, string> = {
    web: s.pWeb,
    mobile: s.pMobile,
    lp: s.pLp,
    unknown: s.pUnknown,
  };
  const platformShort: Record<string, string> = {
    web: s.pWebShort,
    mobile: s.pMobileShort,
    lp: s.pLpShort,
    unknown: s.pUnknown,
  };
  const wLabel = (w: number) => (w === 0 ? s.wAll : w === 30 ? s.w30 : s.w7);
  const query = (over: Record<string, string | number | undefined>) => {
    const params: Record<string, string | number | undefined> = {
      granularity: granularity === "day" ? undefined : granularity,
      date,
      from,
      to,
      sort: sort === "views" ? undefined : sort,
      days: days || undefined,
      ...over,
    };
    const spOut = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined) spOut.set(k, String(v));
    const qs = spOut.toString();
    return qs ? `/admin/stats?${qs}` : "/admin/stats";
  };

  // The pie of the period's visits, in fixed platform order.
  const pieSegments: DonutSegment[] = PLATFORM_ORDER.map((p) => ({
    label: platformLabel[p],
    value: traffic?.by_platform?.[p] ?? 0,
    color: PLATFORM_COLORS[p],
  }));
  const liveBy = traffic?.live.by_platform ?? {};

  return (
    <div>
      {/* The live count goes stale in minutes; the admin shell re-pulls every minute. */}
      <PageHeader title={s.title} />

      {/* The all-time picture first; everything under the period row below is scoped to that period. */}
      <div className="mb-6">
        <OverviewCharts stats={overview} t={t} />
      </div>

      {/* One control row scoping everything below: period first, then grain. */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          {/* In custom-range mode the arrows would have nothing to step. */}
          {!custom && (
            <Link
              href={query({ date: traffic?.period.prev_date })}
              aria-label={s.prev}
              className="w-9 h-9 rounded-lg border flex items-center justify-center hover:bg-[var(--background)]"
            >
              <Chevron dir="left" size={16} />
            </Link>
          )}
          <span className="min-w-[150px] px-2 text-center text-sm font-bold">
            {traffic ? periodLabel(traffic.period, traffic.granularity, locale) : "–"}
          </span>
          {!custom &&
            (traffic?.period.has_next ? (
              <Link
                href={query({ date: traffic.period.next_date })}
                aria-label={s.next}
                className="w-9 h-9 rounded-lg border flex items-center justify-center hover:bg-[var(--background)]"
              >
                <Chevron dir="right" size={16} />
              </Link>
            ) : (
              <span className="w-9 h-9 rounded-lg border flex items-center justify-center opacity-30">
                <Chevron dir="right" size={16} />
              </span>
            ))}
          {(date || custom) && (
            <Link
              href={query({ date: undefined, from: undefined, to: undefined })}
              className="ml-1 text-sm font-semibold text-[var(--primary)] hover:underline"
            >
              {s.backToNow}
            </Link>
          )}
        </div>
        <div className="flex gap-1.5 flex-wrap items-center sm:ml-auto">
          {GRANULARITIES.map((g) => (
            <Link
              key={g}
              href={query({
                granularity: g === "day" ? undefined : g,
                date: undefined,
                from: undefined,
                to: undefined,
              })}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                granularity === g && !custom
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border text-[var(--muted)] hover:bg-[var(--background)]"
              }`}
            >
              {gLabel[g]}
            </Link>
          ))}
          <DateRangePicker from={from} to={to} />
        </div>
      </div>

      {/* KPI row: live (split by client) + this period's totals with deltas. */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger mb-6">
        <Card className="p-5">
          <div className="text-sm text-[var(--muted)] flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--primary)] opacity-60" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--primary)]" />
            </span>
            {s.live}
          </div>
          <div className="stat-num text-3xl font-bold mt-1">{traffic?.live.total ?? 0}</div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--muted)]">
            {(["mobile", "web", "lp"] as const).map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full" style={{ background: PLATFORM_COLORS[p] }} />
                {platformShort[p]} <span className="font-semibold text-[var(--foreground)] tabular-nums">{liveBy[p] ?? 0}</span>
              </span>
            ))}
          </div>
        </Card>
        {(
          [
            ["visits", s.visits],
            ["visitors", s.visitors],
            ["listing_views", s.listingViews],
          ] as const
        ).map(([k, label]) => (
          <Card key={k} className="p-5">
            <div className="text-sm text-[var(--muted)]">{label}</div>
            <div className="mt-1 flex items-center gap-2.5">
              <span className="stat-num text-3xl font-bold">{traffic?.totals[k] ?? 0}</span>
              <Delta cur={traffic?.totals[k] ?? 0} prev={traffic?.prev[k] ?? 0} title={s.vsPrev} />
            </div>
          </Card>
        ))}
      </div>

      {/* Visits over the period */}
      <Card className="p-5 mb-4">
        <div className="text-sm font-bold mb-4">{s.visits}</div>
        {series.length === 0 || series.every((b) => b.visits === 0) ? (
          <div className="py-10 text-center text-[var(--muted)]">{s.empty}</div>
        ) : (
          <BarChart data={bars} height={200} />
        )}
      </Card>

      {/* Side by side at the same height. */}
      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        {/* Listing views over the same buckets */}
        <Card className="p-5 flex flex-col">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold">{s.listingViews}</div>
            <div className="stat-num text-xl font-bold">{traffic?.totals.listing_views ?? 0}</div>
          </div>
          <div className="mt-3 flex flex-1 flex-col justify-end">
            {viewBars.every((b) => b.value === 0) ? (
              <div className="py-6 text-center text-sm text-[var(--muted)]">{s.empty}</div>
            ) : (
              <BarChart data={viewBars} height={220} color="#4f7d5c" showValues={false} />
            )}
          </div>
        </Card>

        {/* Where the period's visits came from */}
        <DonutChart title={s.byPlatform} segments={pieSegments} emptyLabel={s.empty} />
      </div>

      {/* The visit log behind the numbers — folded away until asked for. */}
      <div className="mb-6">
        <CollapsibleCard
          title={s.visitorLog}
          hint={s.visitorLogHint}
          defaultOpen={!!sp.vpage}
          badge={
            <span className="ml-2 shrink-0 rounded-full bg-[var(--border-soft)] px-2.5 py-0.5 text-xs font-semibold tabular-nums">
              {visitors?.meta?.total ?? 0}
            </span>
          }
          actions={<ExportMenu type="visitors" filters={{ from, to }} />}
        >
          {visitorRows.length === 0 ? (
            <div className="p-10 text-center text-[var(--muted)]">{s.empty}</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-[var(--muted)] border-b">
                      <th className="px-4 py-3 font-semibold">{s.vTime}</th>
                      <th className="px-4 py-3 font-semibold">{s.vSource}</th>
                      <th className="px-4 py-3 font-semibold">{s.vDevice}</th>
                      <th className="px-4 py-3 font-semibold">{s.vOpenedFrom}</th>
                      <th className="px-4 py-3 font-semibold text-right">{s.vStayed}</th>
                      <th className="px-4 py-3 font-semibold text-right">{s.tViews}</th>
                      <th className="px-4 py-3 font-semibold">{s.vUser}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {visitorRows.map((v) => (
                      <tr key={v.id} className="hover:bg-[var(--background)]">
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums">{fmtDateTime(v.at, locale)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ background: PLATFORM_COLORS[v.platform ?? "unknown"] }}
                            />
                            {platformShort[v.platform ?? "unknown"] ?? v.platform}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="block font-semibold">{v.device}</span>
                          <span className="block text-xs text-[var(--muted)]">{v.os}</span>
                        </td>
                        <td className="px-4 py-3">
                          {v.in_app ? (
                            <span className="badge badge-amber whitespace-nowrap">{s.vInApp}</span>
                          ) : (
                            <span className="text-[var(--muted)]">{s.vBrowser}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                          {fmtDuration(v.stayed_seconds)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{v.listing_views}</td>
                        <td className="px-4 py-3 truncate max-w-[160px]">
                          {v.user?.name ?? <span className="text-[var(--muted)]">{s.vGuest}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-4">
                <Pagination
                  meta={visitors?.meta}
                  basePath="/admin/stats"
                  params={{
                    granularity: granularity === "day" ? undefined : granularity,
                    date,
                    from,
                    to,
                    sort: sort === "views" ? undefined : sort,
                    days: days || undefined,
                    page: page > 1 ? page : undefined,
                  }}
                  pageParam="vpage"
                  labels={{ prev: s.prev, next: s.next, summary: s.summary }}
                />
              </div>
            </>
          )}
        </CollapsibleCard>
      </div>

      {/* Per-listing funnel */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
        <div className="text-sm font-bold">{s.products}</div>
        <div className="flex flex-wrap gap-1.5 items-center">
          {WINDOWS.map((w) => (
            <Link
              key={w}
              href={query({ days: w || undefined, page: undefined })}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                days === w ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "border text-[var(--muted)] hover:bg-[var(--background)]"
              }`}
            >
              {wLabel(w)}
            </Link>
          ))}
          <ExportMenu type="listing-stats" filters={{ days, sort }} />
        </div>
      </div>
      <p className="text-xs text-[var(--muted)] mb-3">{s.conversionHint}</p>

      <Card>
        {rows.length === 0 ? (
          <div className="p-12 text-center text-[var(--muted)]">{s.empty}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[var(--muted)] border-b">
                  <th className="px-4 py-3 font-semibold">{s.tProduct}</th>
                  {(
                    [
                      ["views", s.tViews],
                      ["orders", s.tOrders],
                    ] as const
                  ).map(([k, label]) => (
                    <th key={k} className="px-4 py-3 font-semibold text-right">
                      <Link href={query({ sort: k === "views" ? undefined : k, page: undefined })} className={sort === k ? "text-[var(--primary)]" : "hover:underline"}>
                        {label}
                        {sort === k && <Chevron dir="down" size={12} className="ml-0.5" />}
                      </Link>
                    </th>
                  ))}
                  <th className="px-4 py-3 font-semibold text-right">{s.tViewers}</th>
                  <th className="px-4 py-3 font-semibold text-right">{s.tCompleted}</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    <Link href={query({ sort: "conversion", page: undefined })} className={sort === "conversion" ? "text-[var(--primary)]" : "hover:underline"}>
                      {s.tConversion}
                      {sort === "conversion" && <Chevron dir="down" size={12} className="ml-0.5" />}
                    </Link>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-[var(--background)]">
                    <td className="px-4 py-3">
                      <Link href={`/marketplace/${r.id}`} className="flex items-center gap-3 min-w-0">
                        {r.photo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.photo_url} alt="" className="h-10 w-10 rounded object-cover shrink-0" />
                        ) : (
                          <span className="h-10 w-10 rounded bg-[var(--border-soft)] shrink-0" />
                        )}
                        <span className="min-w-0">
                          <span className="block font-semibold truncate max-w-[320px]">{r.title}</span>
                          <span className="block text-xs text-[var(--muted)] truncate">
                            {r.provider?.name ?? (r.source && r.source !== "fermachi" ? s.tImported : "")}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right stat-num">{r.views}</td>
                    <td className="px-4 py-3 text-right stat-num">{r.orders}</td>
                    <td className="px-4 py-3 text-right stat-num">{r.viewers}</td>
                    <td className="px-4 py-3 text-right stat-num">{r.completed}</td>
                    <td className="px-4 py-3 text-right stat-num">
                      {r.conversion == null ? "–" : `${(r.conversion * 100).toFixed(1)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-4">
        <Pagination
          meta={listings?.meta}
          basePath="/admin/stats"
          params={{
            granularity: granularity === "day" ? undefined : granularity,
            date,
            from,
            to,
            sort: sort === "views" ? undefined : sort,
            days: days || undefined,
          }}
          labels={{ prev: s.prev, next: s.next, summary: s.summary }}
        />
      </div>
    </div>
  );
}
