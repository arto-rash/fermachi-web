import { DonutChart, type DonutSegment } from "@/components/DonutChart";
import { tSector, tStatus } from "@/lib/i18n";
import type { AdminStats } from "@/lib/api-types";
import type { getT } from "@/lib/locale";

// Fixed slice colours (colorblind-safe, validated as a set); identity follows
// the entity, never the rank.
export const STATUS_COLORS: Record<string, string> = {
  pending: "#f0a92e",
  accepted: "#2f9ed6",
  in_progress: "#1f6b3a",
  completed: "#9aa394",
  cancelled: "#c0392b",
};
export const SECTOR_COLORS = ["#1f6b3a", "#b7791f", "#2f5fa0", "#a13656", "#0e9488", "#7b4fae"];

/**
 * The all-time marketplace picture: bookings by status and farms by sector.
 * Used to sit on the admin home; it lives on Statistika now so the home can
 * lead with the work waiting.
 */
export function OverviewCharts({ stats, t }: { stats: AdminStats | null; t: Awaited<ReturnType<typeof getT>> }) {
  const o = t.admin.overview;
  const b = stats?.bookings;
  const statusSegments: DonutSegment[] = (["pending", "accepted", "in_progress", "completed", "cancelled"] as const).map(
    (k) => ({ label: tStatus(t, k), value: b?.[k] ?? 0, color: STATUS_COLORS[k] }),
  );

  // The top 5 sectors keep their own slice and the tail folds into "Digər":
  // a 13-slice donut is unreadable and no palette survives it.
  const used = (stats?.sectors ?? []).filter((s) => s.farms > 0);
  const sectorSegments: DonutSegment[] = used.slice(0, 5).map((s, i) => ({
    label: tSector(t, s.slug, s.name),
    value: s.farms,
    color: SECTOR_COLORS[i],
  }));
  const tail = used.slice(5).reduce((sum, s) => sum + s.farms, 0);
  if (tail > 0) sectorSegments.push({ label: o.charts.otherSectors, value: tail, color: SECTOR_COLORS[5] });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <DonutChart title={o.charts.bookingsByStatus} segments={statusSegments} emptyLabel={o.charts.empty} />
      <DonutChart title={o.charts.sectors} segments={sectorSegments} emptyLabel={o.charts.empty} />
    </div>
  );
}
