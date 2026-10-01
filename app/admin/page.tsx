import Link from "next/link";
import { Card, CardHeader, Stat, StatusBadge, Chevron, Icon, Avatar, type IconName } from "@/components/ui";
import { DonutChart, type DonutSegment } from "@/components/DonutChart";

// Fixed slice colors for the sector pie (colorblind-safe, validated as a set).
const SECTOR_COLORS = ["#1f6b3a", "#b7791f", "#2f5fa0", "#a13656", "#0e9488", "#7b4fae"];
import {
  adminListBookings,
  adminListPayments,
  adminListSupport,
  adminStats,
  pickArray,
} from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtCompactMoney, fmtMoney, fmtTime, fmtLongDate } from "@/lib/format";
import { tStatus, tSector } from "@/lib/i18n";
import type { AdminStats } from "@/lib/api-types";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  await requireRole("admin");
  const [t, locale, statsRaw, bookingsRes, paymentsRes, openSupportRes] = await Promise.all([
    getT(),
    getLocale(),
    adminStats().catch(() => null),
    adminListBookings().catch(() => ({ data: [] })),
    adminListPayments().catch(() => ({ data: [] })),
    // Just the count of the open-tickets queue for the triage card.
    adminListSupport("open", { per_page: 1 }).catch(() => null),
  ]);
  const stats: AdminStats | null = statsRaw;
  const bookings = pickArray(bookingsRes);
  const payments = pickArray(paymentsRes);
  const o = t.admin.overview;

  const totalUsers = stats?.users?.total ?? 0;
  const providers = stats?.users?.providers ?? 0;
  const suspended = stats?.users?.suspended ?? 0;
  const totalBookings = stats?.bookings?.total ?? bookings.length;
  const activeBookings =
    stats?.bookings?.in_progress ??
    bookings.filter((b) => ["accepted", "in_progress"].includes(b.status)).length;
  const totalRevenue =
    stats?.payments?.completed_total ??
    bookings.filter((b) => b.status === "completed").reduce((s, b) => s + (b.final_price ?? b.quoted_price ?? 0), 0);
  const heldPayments =
    stats?.payments?.pending_total ??
    payments.filter((p) => p.status === "held" || p.status === "pending").reduce((s, p) => s + (p.amount ?? 0), 0);
  const currency = bookings.find((b) => b.currency)?.currency;

  const pendingModeration = stats?.listings?.pending_approval ?? 0;
  const openSupport = openSupportRes?.meta?.total ?? 0;

  const recent = bookings
    .slice()
    .sort((a, b) => +new Date(b.requested_at) - +new Date(a.requested_at))
    .slice(0, 6);

  // Bookings by status — the one chart that earns a donut.
  const b = stats?.bookings;
  const statusSegments: DonutSegment[] = [
    { label: tStatus(t, "pending"), value: b?.pending ?? 0, color: "#f0a92e" },
    { label: tStatus(t, "accepted"), value: b?.accepted ?? 0, color: "#2f9ed6" },
    { label: tStatus(t, "in_progress"), value: b?.in_progress ?? 0, color: "#1f6b3a" },
    { label: tStatus(t, "completed"), value: b?.completed ?? 0, color: "#9aa394" },
    { label: tStatus(t, "cancelled"), value: b?.cancelled ?? 0, color: "#c0392b" },
  ];
  // Sectors as a pie: the top 5 keep their own slice and the tail folds into
  // "Digər" — a 13-slice donut is unreadable and no palette survives it.
  const sectorsUsed = (stats?.sectors ?? []).filter((s) => s.farms > 0);
  const sectorSegments: DonutSegment[] = sectorsUsed.slice(0, 5).map((s, i) => ({
    label: tSector(t, s.slug, s.name),
    value: s.farms,
    color: SECTOR_COLORS[i],
  }));
  const sectorTail = sectorsUsed.slice(5).reduce((sum, s) => sum + s.farms, 0);
  if (sectorTail > 0) {
    sectorSegments.push({ label: o.charts.otherSectors, value: sectorTail, color: SECTOR_COLORS[5] });
  }

  // The three triage queues an admin lands here to clear.
  // Soft-tinted chips, same language as the farmer home + the Manage grid below
  // (not the loud gradient tiles). A quiet per-queue tint hints at severity.
  const triage: { label: string; value: number; href: string; icon: IconName; bg: string; fg: string }[] = [
    { label: o.pendingModeration, value: pendingModeration, href: "/admin/listings", icon: "shield", bg: "#fdf3df", fg: "#b7791f" },
    { label: o.openSupport, value: openSupport, href: "/admin/support", icon: "chat", bg: "#dfeaf8", fg: "#2f5fa0" },
    { label: o.suspendedUsers, value: suspended, href: "/admin/users", icon: "users", bg: "#fbe4e0", fg: "#c0392b" },
  ];

  // Quick links to every admin section (the dashboard's navigational job).
  const manage: { label: string; href: string; icon: IconName }[] = [
    { label: t.nav.stats, href: "/admin/stats", icon: "chart" },
    { label: t.nav.moderation, href: "/admin/listings", icon: "shield" },
    { label: t.nav.users, href: "/admin/users", icon: "users" },
    { label: t.nav.support, href: "/admin/support", icon: "chat" },
    { label: t.nav.conversations, href: "/admin/conversations", icon: "eye" },
    { label: t.nav.bookings, href: "/admin/bookings", icon: "cart" },
    { label: t.nav.payments, href: "/admin/payments", icon: "card" },
    { label: t.nav.legal, href: "/admin/legal", icon: "doc" },
    { label: t.nav.banners, href: "/admin/banners", icon: "image" },
    { label: t.nav.settings, href: "/admin/settings", icon: "gear" },
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="hero-panel glow-primary rounded-3xl p-6 sm:p-7 animate-rise">
        <div className="text-xs uppercase tracking-wider opacity-80">{fmtLongDate(new Date(), locale, true)}</div>
        <h1 className="text-[26px] sm:text-3xl font-bold mt-1.5 flex items-center gap-2.5">
          {o.title}
          <span className="animate-float inline-block text-[var(--primary)]">
            <Icon name="seedling" size={24} />
          </span>
        </h1>
      </div>

      {/* KPIs — each routes to its section. */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger">
        <Link href="/admin/users" className="block press">
          <Stat label={o.totalUsers} value={totalUsers} hint={`${providers} ${t.nav.fleet.toLowerCase()}`} />
        </Link>
        <Link href="/admin/bookings" className="block press">
          <Stat label={o.totalBookings} value={totalBookings} hint={o.activeHint(activeBookings)} />
        </Link>
        <Link href="/admin/payments" className="block press">
          <Stat label={o.gmv} value={fmtCompactMoney(totalRevenue, currency, locale)} />
        </Link>
        <Link href="/admin/payments" className="block press">
          <Stat label={o.inEscrow} value={fmtMoney(heldPayments, currency, locale)} />
        </Link>
      </div>

      {/* Needs attention — the queues to clear. */}
      <div>
        <div className="text-sm font-bold mb-2">{o.needsAttention}</div>
        <div className="grid sm:grid-cols-3 gap-4 stagger">
          {triage.map((q) => (
            <Link key={q.href + q.label} href={q.href} className="block press">
              <Card className="p-5 flex items-center gap-4 card-hover">
                <span
                  className="w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: q.bg, color: q.fg }}
                >
                  <Icon name={q.icon} size={20} />
                </span>
                <div className="flex-1">
                  <div className="stat-num text-[26px] leading-none font-bold">{q.value}</div>
                  <div className="text-xs text-[var(--muted)] mt-1">
                    {q.value === 0 ? o.allClear : q.label}
                  </div>
                </div>
                <Chevron dir="right" size={16} />
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Two charts, not four donuts. */}
      <div className="grid lg:grid-cols-2 gap-4">
        <DonutChart title={o.charts.bookingsByStatus} segments={statusSegments} emptyLabel={o.charts.empty} />
        <DonutChart title={o.charts.sectors} segments={sectorSegments} emptyLabel={o.charts.empty} />
      </div>

      {/* Recent bookings — styled rows, not a bare table. */}
      <Card>
        <CardHeader
          title={o.recent}
          action={
            <Link href="/admin/bookings" className="inline-flex items-center gap-1 text-sm text-[var(--primary)] font-medium">
              {o.all} <Chevron dir="right" size={13} />
            </Link>
          }
        />
        {recent.length === 0 ? (
          <div className="p-10 text-center text-[var(--muted)]">{o.noBookings}</div>
        ) : (
          <ul className="divide-y">
            {recent.map((bk) => (
              <li key={bk.id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={bk.customer?.name ?? "?"} src={bk.customer?.avatar_url} color="#1f6b3a" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{bk.customer?.name ?? bk.reference}</div>
                  <div className="text-xs text-[var(--muted)] truncate">
                    {bk.reference} · {bk.requested_at ? fmtTime(bk.requested_at, locale) : ""}
                  </div>
                </div>
                <StatusBadge status={bk.status} />
                <div className="text-sm font-semibold tabular-nums w-20 text-right">
                  {fmtMoney(bk.final_price ?? bk.quoted_price ?? 0, bk.currency, locale)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Manage — every admin section, one tap away. */}
      <div>
        <div className="text-sm font-bold mb-2">{o.manage}</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4 stagger">
          {manage.map((m) => (
            <Link key={m.href} href={m.href} className="block press">
              <Card className="p-4 flex items-center gap-3 card-hover">
                <span className="w-10 h-10 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                  <Icon name={m.icon} size={20} />
                </span>
                <span className="flex-1 font-medium text-sm">{m.label}</span>
                <Chevron dir="right" size={14} />
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
