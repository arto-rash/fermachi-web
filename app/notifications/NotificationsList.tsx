"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { hrefFor } from "@/components/NotificationsBell";
import { Empty, Icon, type IconName } from "@/components/ui";
import { relative } from "@/lib/format";
import type { Notification } from "@/lib/api-types";
import { markAllReadAction, markReadAction } from "./actions";

// The app's icon per notification type (features/misc/notifications_screen.dart).
const TYPE_ICON: Record<string, IconName> = {
  open_request: "megaphone",
  booking_requested: "receipt",
  booking_accepted: "checkCircle",
  price_proposed: "cash",
  price_agreed: "checkDone",
  booking_cancelled: "closeCircle",
  booking_completed: "flag",
  booking_withdrawn: "logout",
  booking_expired: "time",
  listing_submitted: "tag",
  listing_approved: "checkCircle",
  listing_rejected: "closeCircle",
  auction_live: "gavel",
  auction_outbid: "trend",
  auction_ending_soon: "time",
  auction_won: "ribbon",
  auction_sold: "cash",
  auction_reserve_not_met: "alert",
  auction_unsold: "closeCircle",
  auction_payment_reminder: "card",
  auction_unpaid: "closeCircle",
  auction_cancelled: "closeCircle",
  support_reply: "chat",
  support_message: "chat",
  tractor_equipment_approved: "checkCircle",
  tractor_equipment_rejected: "closeCircle",
  admin_status_changed: "sync",
  tractor_completed_cash: "cash",
  tractor_cash_due: "cash",
  tractor_crew_added: "tractor",
  tractor_job_taken_by_crew: "person",
};

function typeOf(n: Notification): string {
  return String((n.data as Record<string, unknown> | null)?.type ?? n.type ?? "");
}

function iconFor(n: Notification): IconName {
  const type = typeOf(n);
  if (TYPE_ICON[type]) return TYPE_ICON[type];
  const lt = type.toLowerCase();
  if (lt.includes("support") || lt.includes("message")) return "chat";
  if (lt.includes("listing")) return "image";
  if (lt.includes("booking")) return "receipt";
  if (lt.includes("payment")) return "cash";
  return "bell";
}

export function MarkAllRead() {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await markAllReadAction();
          router.refresh();
        })
      }
      className="min-h-11 px-1.5 text-[13px] font-bold text-[var(--primary)] disabled:opacity-50"
    >
      {pending ? t.notifications.marking : t.notifications.markAllRead}
    </button>
  );
}

/** The side panel's groups, by notification type. */
type Group = "orders" | "auctions" | "listings" | "messages";

function groupOf(n: Notification): Group | null {
  const type = typeOf(n).toLowerCase();
  if (type.startsWith("auction")) return "auctions";
  if (type.startsWith("listing")) return "listings";
  if (type.includes("support") || type.includes("message")) return "messages";
  if (type.startsWith("booking") || type.startsWith("price") || type === "open_request") return "orders";
  return null;
}

/**
 * The page body. Phone: the list alone. Laptop: the list on the left and a
 * sticky panel on the right with the counts, "mark all read" and a filter by
 * kind (only the kinds that are actually in the list).
 */
export function NotificationsView({ items, unread }: { items: Notification[]; unread: number }) {
  const t = useT();
  const [group, setGroup] = useState<Group | null>(null);

  if (items.length === 0) {
    return <Empty icon="bell" title={t.notifications.noNotifications} hint={t.notifications.allCaughtUp} />;
  }

  const labels: Record<Group, string> = {
    orders: t.notifications.filterOrders,
    auctions: t.notifications.filterAuctions,
    listings: t.notifications.filterListings,
    messages: t.notifications.filterMessages,
  };
  const counts = new Map<Group, number>();
  for (const n of items) {
    const g = groupOf(n);
    if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  const groups = (Object.keys(labels) as Group[]).filter((g) => counts.has(g));
  const shown = group ? items.filter((n) => groupOf(n) === group) : items;

  const option = (key: Group | null, label: string, count: number) => (
    <button
      key={key ?? "all"}
      type="button"
      onClick={() => setGroup(key)}
      aria-pressed={group === key}
      className={`flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left text-sm font-semibold transition-colors ${
        group === key
          ? "bg-[var(--primary-soft)] text-[var(--primary)]"
          : "text-[var(--foreground)] hover:bg-[var(--border-soft)]"
      }`}
    >
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="text-xs tabular-nums text-[var(--muted)]">{count}</span>
    </button>
  );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-5">
      <NotificationsList items={shown} />
      <aside className="hidden lg:sticky lg:top-4 lg:block">
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
          <div className="text-[13px] font-semibold text-[var(--muted)]">
            {t.notifications.summary(items.length, unread)}
          </div>
          {unread > 0 && (
            <div className="-ml-1.5 mt-1">
              <MarkAllRead />
            </div>
          )}
          {groups.length > 1 && (
            <div className="mt-3 space-y-1 border-t border-[var(--border)] pt-3">
              {option(null, t.notifications.filterAll, items.length)}
              {groups.map((g) => option(g, labels[g], counts.get(g) ?? 0))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export function NotificationsList({ items }: { items: Notification[] }) {
  const { locale } = useLocale();
  const router = useRouter();
  const [read, setRead] = useState<Set<string>>(new Set());

  return (
    <ul className="divide-y divide-[var(--border)] lg:rounded-[20px] lg:border lg:border-[var(--border)] lg:bg-[var(--card)] lg:px-4 lg:shadow-[var(--shadow-card)]">
      {items.map((n) => {
        const unread = !n.read_at && !read.has(n.id);
        const href = hrefFor(n);
        return (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => {
                if (unread) {
                  setRead((s) => new Set(s).add(n.id));
                  void markReadAction(n.id);
                }
                if (href) router.push(href);
              }}
              className="flex w-full items-start gap-3 py-3 text-left active:opacity-70"
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                  unread ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "bg-[var(--gray-soft)] text-[var(--muted)]"
                }`}
              >
                <Icon name={iconFor(n)} size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[15px] ${unread ? "font-bold" : "font-semibold"}`}>{n.title ?? n.type}</span>
                {n.body && <span className="mt-0.5 block text-[13px] text-[var(--muted)]">{n.body}</span>}
                <span className="mt-0.5 block text-xs text-[var(--muted-soft)]">{relative(n.created_at, locale)}</span>
              </span>
              {unread && <span className="ml-2 mt-1.5 h-[9px] w-[9px] shrink-0 rounded-full bg-[var(--primary)]" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
