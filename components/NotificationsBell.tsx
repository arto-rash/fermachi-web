"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useT } from "./LocaleProvider";
import { fmtDateTime, relative } from "@/lib/format";
import { markAllReadAction, markReadAction } from "@/app/notifications/actions";
import type { Notification } from "@/lib/api-types";

/**
 * Where a notification should take you (the place the action is needed). Booking
 * notifications all go to the merged booking detail (works for either party);
 * open requests, listings and support route to their own screens.
 */
function hrefFor(n: Notification): string | null {
  const d = (n.data ?? {}) as Record<string, unknown>;
  const bookingId = d.booking_id as number | string | undefined;
  const listingId = d.listing_id as number | string | undefined;
  const threadId = d.support_thread_id as number | string | undefined;
  const auctionId = d.auction_id as number | string | undefined;
  // Auction notifications: the ones that are really about money point at the
  // order; the rest point at the lot.
  const type = String(d.type ?? "");
  if (auctionId || type.startsWith("auction_")) {
    if (bookingId && ["auction_won", "auction_sold", "auction_payment_reminder", "auction_unpaid"].includes(type)) {
      return `/farmer/bookings/${bookingId}`;
    }
    return auctionId ? `/auctions/${auctionId}` : "/farmer/auctions";
  }
  switch (n.type) {
    case "open_request":
      return "/farmer/requests";
    case "support_reply":
      return "/support";
    case "support_message":
      return threadId ? `/admin/support/${threadId}` : "/admin/support";
    case "listing_submitted":
      return listingId ? `/admin/listings/${listingId}` : "/admin/listings";
    case "listing_approved":
    case "listing_rejected":
      return listingId ? `/farmer/listings/${listingId}` : "/farmer/listings";
    default:
      // booking_* / request_claimed / price_* — the merged booking detail.
      return bookingId ? `/farmer/bookings/${bookingId}` : null;
  }
}

interface Props {
  initialItems: Notification[];
  initialUnread: number;
}

export function NotificationsBell({ initialItems, initialUnread }: Props) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(initialItems);
  const [unread, setUnread] = useState(initialUnread);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  // Keep server-fetched data in sync if it changes (e.g. router.refresh).
  useEffect(() => setItems(initialItems), [initialItems]);
  useEffect(() => setUnread(initialUnread), [initialUnread]);

  // Close on outside click + ESC.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function markAll() {
    start(async () => {
      await markAllReadAction();
      const now = new Date().toISOString();
      setItems((cur) => cur.map((n) => ({ ...n, read_at: n.read_at ?? now })));
      setUnread(0);
      router.refresh();
    });
  }

  // Clicking a notification closes the panel, marks it read (optimistically +
  // on the server) and navigates to where the action is needed (the <Link>).
  function activate(n: Notification) {
    setOpen(false);
    if (n.read_at) return;
    const now = new Date().toISOString();
    setItems((cur) => cur.map((x) => (x.id === n.id ? { ...x, read_at: now } : x)));
    setUnread((u) => Math.max(0, u - 1));
    void markReadAction(n.id);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#f0f3ec] transition-colors"
        aria-label={t.notifications.title}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9zM10 21a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
            style={{ background: "var(--danger)" }}
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-2 w-[360px] max-w-[92vw] card shadow-lg z-50 overflow-hidden">
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm">{t.notifications.title}</div>
              <div className="text-[11px] text-[var(--muted)]">
                {t.notifications.summary(items.length, unread)}
              </div>
            </div>
            {unread > 0 && (
              <button
                onClick={markAll}
                disabled={pending}
                className="btn btn-ghost btn-sm disabled:opacity-50"
              >
                {pending ? t.notifications.marking : t.notifications.markAllRead}
              </button>
            )}
          </div>
          <div className="max-h-[60vh] overflow-y-auto divide-soft">
            {items.length === 0 && (
              <div className="p-10 text-center text-sm text-[var(--muted)]">
                {t.notifications.empty}
              </div>
            )}
            {items.map((n) => {
              const href = hrefFor(n);
              const inner = (
                <>
                  <span
                    className="w-2 h-2 rounded-full mt-2 shrink-0"
                    style={{ background: n.read_at ? "transparent" : "var(--primary)" }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-medium text-sm">{n.title ?? n.type}</div>
                      <div
                        className="text-[10px] text-[var(--muted)] shrink-0"
                        title={fmtDateTime(n.created_at, locale)}
                      >
                        {relative(n.created_at, locale)}
                      </div>
                    </div>
                    {n.body && (
                      <div className="text-xs text-[var(--muted)] mt-0.5 line-clamp-2">{n.body}</div>
                    )}
                  </div>
                </>
              );
              const cls = `px-4 py-3 flex items-start gap-3 ${n.read_at ? "" : "bg-[#f3f8f1]"} ${
                href ? "hover:bg-[#eef3ea] transition-colors" : ""
              }`;
              return href ? (
                <Link key={n.id} href={href} onClick={() => activate(n)} className={cls}>
                  {inner}
                </Link>
              ) : (
                <div key={n.id} className={cls}>
                  {inner}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
