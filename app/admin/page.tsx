import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/AppShell";
import { Avatar, Card, Chevron, Icon, Stat, type IconName } from "@/components/ui";
import { adminActivity, adminInbox, adminStats } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtCompactMoney, fmtMoney, relative } from "@/lib/format";
import { activityHref, activityText } from "@/lib/admin-activity";
import type { AdminActivity, AdminInbox } from "@/lib/api-types";

export const dynamic = "force-dynamic";

/** How many items of each queue the home shows (the API sends up to 5). */
const SHOWN = 3;

/**
 * The admin home: the work waiting, then what was done. Numbers sit in one
 * compact strip; the charts live on Statistika.
 */
export default async function AdminInboxPage() {
  await requireRole("admin");
  const [t, locale, inbox, stats, activity] = await Promise.all([
    getT(),
    getLocale(),
    adminInbox().catch(() => null),
    adminStats().catch(() => null),
    // Support replies are the noisiest action; the feed is about decisions.
    adminActivity({ per_page: 8, exclude: "support.replied" }).catch(() => null),
  ]);
  const o = t.admin.overview;
  const ib = t.admin.inbox;
  const counts = inbox?.counts;

  return (
    <div className="space-y-6">
      <PageHeader title={t.nav.inbox} />

      {/* The numbers, each a door to its list. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link href="/admin/users" className="block press">
          <Stat label={o.totalUsers} value={stats?.users?.total ?? 0} />
        </Link>
        <Link href="/admin/bookings" className="block press">
          <Stat label={o.totalBookings} value={stats?.bookings?.total ?? 0} hint={o.activeHint(stats?.bookings?.in_progress ?? 0)} />
        </Link>
        <Link href="/admin/payments" className="block press">
          <Stat
            label={o.gmv}
            value={fmtCompactMoney(stats?.payments?.completed_total ?? 0, undefined, locale)}
            // Cash tractor jobs: the commission owners still owe us.
            hint={(stats?.payments?.commission_owed_total ?? 0) > 0 ? `${t.adminEdit.commissionOwed}: ${fmtMoney(stats?.payments?.commission_owed_total ?? 0, undefined, locale)}` : undefined}
          />
        </Link>
        <Link href="/admin/payments?status=held" className="block press">
          <Stat label={o.inEscrow} value={fmtMoney(stats?.payments?.pending_total ?? 0, undefined, locale)} />
        </Link>
      </div>

      {counts && counts.total === 0 && (
        <div className="flex items-center gap-3 rounded-2xl bg-[var(--primary-soft)] px-5 py-4 font-semibold text-[var(--primary)]">
          <Icon name="checkCircle" size={22} />
          {ib.allClear}
        </div>
      )}

      {/* The queues, busiest first so the work leads. */}
      {inbox && (
        <div className="grid gap-4 lg:grid-cols-2">
          {queues(inbox, t, locale)
            .sort((a, b) => Number(b.count > 0) - Number(a.count > 0))
            .map((q) => (
              <Queue key={q.id} {...q} seeAllLabel={ib.seeAll} emptyLabel={ib.nothing} />
            ))}
        </div>
      )}

      <RecentActivity items={activity?.data ?? []} t={t} locale={locale} />
    </div>
  );
}

type T = Awaited<ReturnType<typeof getT>>;
type Locale = Awaited<ReturnType<typeof getLocale>>;
type Row = { key: string; href: string; lead: ReactNode; title: string; sub: string; chip?: string };
type QueueProps = { id: string; title: string; icon: IconName; count: number; href: string; rows: Row[] };

function queues(inbox: AdminInbox, t: T, locale: Locale): QueueProps[] {
  const ib = t.admin.inbox;
  const at = t.admin.attention;
  // Used by the parked listings and auctions sections (MARKET / HƏRRAC (disabled)).
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const thumb = (src?: string | null) =>
    src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
    ) : (
      <span className="h-11 w-11 shrink-0 rounded-lg bg-[var(--border-soft)]" />
    );

  return [
    // MARKET (disabled): the listings moderation queue was the first section.
    {
      id: "support",
      title: ib.support,
      icon: "help",
      count: inbox.counts.support_awaiting,
      href: "/admin/support",
      rows: inbox.support.map((s) => ({
        key: `s${s.id}`,
        href: `/admin/support/${s.id}`,
        lead: <Avatar name={s.user?.name ?? "?"} src={s.user?.avatar_url} size={44} />,
        title: s.user?.name ?? "–",
        sub: [s.latest_message?.body, relative(s.last_message_at, locale)].filter(Boolean).join(" · "),
      })),
    },
    {
      id: "bookings",
      title: ib.bookings,
      icon: "receipt",
      count: inbox.counts.bookings_attention,
      href: "/admin/bookings?attention=1",
      rows: inbox.bookings.map((b) => ({
        key: `b${b.id}`,
        href: `/admin/bookings/${b.id}`,
        lead: <Avatar name={b.customer?.name ?? "?"} src={b.customer?.avatar_url} size={44} />,
        title: `${b.reference} · ${b.customer?.name ?? ""}`,
        sub: b.listing?.title ?? "",
        chip: b.attention_reason ? at.booking[b.attention_reason] : undefined,
      })),
    },
    {
      id: "approvals",
      title: ib.approvals,
      icon: "tractor",
      count: inbox.counts.approvals_pending ?? 0,
      href: "/admin/approvals",
      rows: (inbox.approvals ?? []).map((a) => ({
        key: `u${a.user.id}`,
        href: `/admin/users/${a.user.id}`,
        lead: <Avatar name={a.user.name} src={a.user.avatar_url} size={44} />,
        title: a.user.name,
        sub: [a.owner?.status === "pending" ? t.adminTractor.owner : null, a.operator?.status === "pending" ? t.adminTractor.operator : null]
          .filter(Boolean)
          .join(" · "),
      })),
    },
    // HƏRRAC (disabled): the auction queue. Uncomment to bring it back.
    // {
    //   id: "auctions",
    //   title: ib.auctions,
    //   icon: "gavel",
    //   count: inbox.counts.auctions_attention,
    //   href: "/admin/auctions",
    //   rows: [
    //     ...inbox.auctions.map((a) => ({
    //       key: `a${a.id}`,
    //       href: `/auctions/${a.id}`,
    //       lead: thumb(a.listing?.photos?.[0] ?? a.listing?.photo_url),
    //       title: a.listing?.title ?? `#${a.id}`,
    //       sub: a.listing?.provider?.name ?? "",
    //       chip: a.attention_reason ? at.auction[a.attention_reason] : undefined,
    //     })),
    //     ...inbox.sales.map((e) => ({
    //       key: `e${e.id}`,
    //       href: `/admin/auctions/sales/${e.id}`,
    //       lead: thumb(e.photo_url),
    //       title: e.title,
    //       sub: `${ib.sale} · ${relative(e.starts_at, locale)}`,
    //       chip: at.auction.sale_unpublished,
    //     })),
    //   ],
    // },
  ];
}

function Queue({
  title,
  icon,
  count,
  href,
  rows,
  seeAllLabel,
  emptyLabel,
}: QueueProps & { seeAllLabel: string; emptyLabel: string }) {
  return (
    <Card className="flex flex-col">
      <Link href={href} className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4 hover:bg-[var(--border-soft)]">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
          <Icon name={icon} size={20} />
        </span>
        <span className="flex-1 font-semibold leading-tight">{title}</span>
        <span className={`badge tabular-nums ${count > 0 ? "badge-red" : "badge-gray"}`}>{count}</span>
        <Chevron dir="right" size={14} />
      </Link>
      {rows.length === 0 ? (
        <div className="flex items-center gap-2 px-5 py-6 text-sm text-[var(--muted)]">
          <Icon name="checkCircle" size={18} />
          {emptyLabel}
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {rows.slice(0, SHOWN).map((r) => (
            <li key={r.key}>
              <Link href={r.href} className="flex items-center gap-3 px-5 py-3 hover:bg-[var(--border-soft)]">
                {r.lead}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.title}</span>
                  {r.sub && <span className="block truncate text-xs text-[var(--muted)]">{r.sub}</span>}
                </span>
                {r.chip && <span className="badge badge-amber shrink-0">{r.chip}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {count > SHOWN && (
        <Link href={href} className="mt-auto border-t border-[var(--border)] px-5 py-3 text-sm font-medium text-[var(--primary)]">
          {seeAllLabel} ({count})
        </Link>
      )}
    </Card>
  );
}

function RecentActivity({ items, t, locale }: { items: AdminActivity[]; t: T; locale: Locale }) {
  return (
    <Card>
      <Link href="/admin/activity" className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4 hover:bg-[var(--border-soft)]">
        <span className="flex-1 font-semibold">{t.admin.inbox.recentActivity}</span>
        <span className="text-sm font-medium text-[var(--primary)]">{t.admin.inbox.seeAll}</span>
        <Chevron dir="right" size={14} />
      </Link>
      {items.length === 0 ? (
        <div className="px-5 py-6 text-sm text-[var(--muted)]">{t.admin.inbox.noActivity}</div>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {items.map((a) => {
            const href = activityHref(a);
            const body = (
              <>
                <Avatar name={a.actor?.name ?? "?"} src={a.actor?.avatar_url} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{activityText(a, t)}</span>
                  <span className="block truncate text-xs text-[var(--muted)]">
                    {a.actor?.name ?? "–"} · {relative(a.created_at, locale)}
                  </span>
                </span>
              </>
            );
            return (
              <li key={a.id}>
                {href ? (
                  <Link href={href} className="flex items-center gap-3 px-5 py-3 hover:bg-[var(--border-soft)]">
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-5 py-3">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
