import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { AutoRefresh } from "@/components/AutoRefresh";
import { BarChart } from "@/components/Chart";
import { Pagination } from "@/components/Pagination";
import { Card, Stat } from "@/components/ui";
import { getLocale, getT } from "@/lib/locale";
import { adminTraffic, adminListingStats, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE, toPage } from "@/lib/pagination";

export const dynamic = "force-dynamic";

const GRANULARITIES = ["hour", "day", "week", "month", "year"] as const;
type Granularity = (typeof GRANULARITIES)[number];
const SORTS = ["views", "orders", "conversion"] as const;
type Sort = (typeof SORTS)[number];
/** Rolling windows for the listing table (days; 0 = all time). */
const WINDOWS = [0, 30, 7] as const;

function bucketLabel(bucket: string, g: Granularity, locale: string): string {
  const d = new Date(bucket);
  if (g === "hour") return bucket.slice(11, 16);
  if (g === "month") return d.toLocaleDateString(locale, { month: "short" });
  if (g === "year") return String(d.getFullYear());
  return d.toLocaleDateString(locale, { day: "numeric", month: "numeric" });
}

export default async function AdminStatsPage({
  searchParams,
}: {
  searchParams: Promise<{ granularity?: string; sort?: string; days?: string; page?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const granularity: Granularity = (GRANULARITIES as readonly string[]).includes(sp.granularity ?? "")
    ? (sp.granularity as Granularity)
    : "day";
  const sort: Sort = (SORTS as readonly string[]).includes(sp.sort ?? "") ? (sp.sort as Sort) : "views";
  const days = sp.days && WINDOWS.some((w) => w > 0 && String(w) === sp.days) ? Number(sp.days) : 0;
  const page = toPage(sp.page);

  const [t, locale, traffic, listings] = await Promise.all([
    getT(),
    getLocale(),
    adminTraffic(granularity).catch(() => null),
    adminListingStats({ sort, days: days || undefined, page, per_page: PAGE_SIZE }).catch(() => null),
  ]);
  const s = t.admin.stats;
  const rows = listings ? pickArray(listings) : [];

  // Keep axis labels readable (at most ~8); every bar still names its exact
  // bucket + value in the hover tooltip.
  const series = traffic?.series ?? [];
  const step = Math.max(1, Math.ceil(series.length / 8));
  const bars = series.map((b, i) => ({
    label: i % step === 0 ? bucketLabel(b.bucket, granularity, locale) : "",
    title: bucketLabel(b.bucket, granularity, locale),
    value: b.visits,
  }));
  const viewBars = series.map((b, i) => ({
    label: i % step === 0 ? bucketLabel(b.bucket, granularity, locale) : "",
    title: bucketLabel(b.bucket, granularity, locale),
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
  const wLabel = (w: number) => (w === 0 ? s.wAll : w === 30 ? s.w30 : s.w7);
  const query = (over: Record<string, string | number | undefined>) => {
    const params: Record<string, string | number | undefined> = {
      granularity: granularity === "day" ? undefined : granularity,
      sort: sort === "views" ? undefined : sort,
      days: days || undefined,
      ...over,
    };
    const spOut = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined) spOut.set(k, String(v));
    const qs = spOut.toString();
    return qs ? `/admin/stats?${qs}` : "/admin/stats";
  };

  const totalViews = series.reduce((acc, b) => acc + b.listing_views, 0);

  return (
    <div>
      {/* The live count goes stale in minutes, so quietly re-pull. */}
      <AutoRefresh seconds={60} />
      <PageHeader title={s.title} />

      {/* Traffic KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger mb-6">
        <Card className="p-5">
          <div className="text-sm text-[var(--muted)] flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2f9e44] opacity-60" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#2f9e44]" />
            </span>
            {s.live}
          </div>
          <div className="stat-num text-3xl font-bold mt-1">{traffic?.live ?? 0}</div>
        </Card>
        <Stat label={`${s.visits} · ${s.today}`} value={traffic?.totals.today ?? 0} />
        <Stat label={`${s.visits} · ${s.last7d}`} value={traffic?.totals.last_7d ?? 0} />
        <Stat label={`${s.visits} · ${s.last30d}`} value={traffic?.totals.last_30d ?? 0} />
      </div>

      {/* Visits over time */}
      <Card className="p-5 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="text-sm font-bold">{s.visits}</div>
          <div className="flex gap-1.5 flex-wrap">
            {GRANULARITIES.map((g) => (
              <Link
                key={g}
                href={query({ granularity: g === "day" ? undefined : g })}
                className={`rounded-lg px-3 py-1.5 text-sm ${
                  granularity === g ? "bg-[var(--primary)] text-white" : "border text-[var(--muted)] hover:bg-[#f6f8f3]"
                }`}
              >
                {gLabel[g]}
              </Link>
            ))}
          </div>
        </div>
        {series.length === 0 || series.every((b) => b.visits === 0) ? (
          <div className="py-10 text-center text-[var(--muted)]">{s.empty}</div>
        ) : (
          <BarChart data={bars} height={180} />
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        {/* Listing views over the same window (same buckets as the visits chart) */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold">{s.listingViews}</div>
            <div className="stat-num text-xl font-bold">{totalViews}</div>
          </div>
          <div className="mt-3">
            {viewBars.every((b) => b.value === 0) ? (
              <div className="py-6 text-center text-sm text-[var(--muted)]">{s.empty}</div>
            ) : (
              <BarChart data={viewBars} height={110} color="#4f7d5c" showValues={false} />
            )}
          </div>
        </Card>

        {/* Where the visits come from */}
        <Card className="p-5">
          <div className="text-sm font-bold mb-3">{s.byPlatform}</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(traffic?.by_platform ?? {}).map(([p, n]) => (
              <span key={p} className="rounded-full bg-[#eef1ea] px-3.5 py-1.5 text-sm">
                <span className="font-semibold">{platformLabel[p] ?? p}</span>{" "}
                <span className="text-[var(--muted)]">{n}</span>
              </span>
            ))}
            {Object.keys(traffic?.by_platform ?? {}).length === 0 && (
              <span className="text-sm text-[var(--muted)]">{s.empty}</span>
            )}
          </div>
        </Card>
      </div>

      {/* Per-listing funnel */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="text-sm font-bold">{s.products}</div>
        <div className="flex gap-1.5">
          {WINDOWS.map((w) => (
            <Link
              key={w}
              href={query({ days: w || undefined, page: undefined })}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                days === w ? "bg-[var(--primary)] text-white" : "border text-[var(--muted)] hover:bg-[#f6f8f3]"
              }`}
            >
              {wLabel(w)}
            </Link>
          ))}
        </div>
      </div>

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
                        {sort === k ? " ↓" : ""}
                      </Link>
                    </th>
                  ))}
                  <th className="px-4 py-3 font-semibold text-right">{s.tCompleted}</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    <Link href={query({ sort: "conversion", page: undefined })} className={sort === "conversion" ? "text-[var(--primary)]" : "hover:underline"}>
                      {s.tConversion}
                      {sort === "conversion" ? " ↓" : ""}
                    </Link>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#f6f8f3]">
                    <td className="px-4 py-3">
                      <Link href={`/marketplace/${r.id}`} className="flex items-center gap-3 min-w-0">
                        {r.photo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.photo_url} alt="" className="h-10 w-10 rounded object-cover shrink-0" />
                        ) : (
                          <span className="h-10 w-10 rounded bg-[#eef1ea] shrink-0" />
                        )}
                        <span className="min-w-0">
                          <span className="block font-semibold truncate max-w-[320px]">{r.title}</span>
                          <span className="block text-xs text-[var(--muted)] truncate">{r.provider?.name}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right stat-num">{r.views}</td>
                    <td className="px-4 py-3 text-right stat-num">{r.orders}</td>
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
            sort: sort === "views" ? undefined : sort,
            days: days || undefined,
          }}
          labels={{ prev: s.prev, next: s.next, summary: s.summary }}
        />
      </div>
    </div>
  );
}
