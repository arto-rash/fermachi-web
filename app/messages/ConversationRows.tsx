"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/ui";

export type ConversationRow = {
  id: number;
  title: string;
  subtitle: string;
  avatarName: string;
  avatarSrc: string | null;
  unread: number;
  time: string;
};

/**
 * The app's conversation rows: photo, names, the last message, the time; unread ones bold, the
 * time green, the count in a green bubble. "page" is the phone list; "rail" is
 * the laptop's side list, where the open chat is highlighted.
 */
export function ConversationRows({ rows, variant }: { rows: ConversationRow[]; variant: "page" | "rail" }) {
  const pathname = usePathname();
  const rail = variant === "rail";
  return (
    <ul
      className={
        rail
          ? "space-y-0.5 p-2"
          : "divide-y divide-[var(--border)] lg:rounded-[20px] lg:border lg:border-[var(--border)] lg:bg-[var(--card)] lg:px-4 lg:shadow-[var(--shadow-card)]"
      }
    >
      {rows.map((r) => {
        const href = `/messages/${r.id}`;
        const active = rail && pathname === href;
        return (
          <li key={r.id}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                rail
                  ? `flex items-center gap-3 rounded-[14px] px-2.5 py-2.5 transition-colors ${
                      active ? "bg-[var(--primary-soft)]" : "hover:bg-[var(--border-soft)]"
                    }`
                  : "flex items-center gap-3 py-3 active:scale-[0.99]"
              }
            >
              <Avatar name={r.avatarName} src={r.avatarSrc} size={rail ? 42 : 46} />
              <div className="min-w-0 flex-1">
                <div className={`truncate text-[15px] ${r.unread > 0 ? "font-extrabold" : "font-bold"}`}>{r.title}</div>
                {r.subtitle && (
                  <div
                    className={`mt-0.5 truncate text-[13px] ${
                      r.unread > 0 ? "font-semibold text-[var(--foreground)]" : "text-[var(--muted)]"
                    }`}
                  >
                    {r.subtitle}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className={`text-xs ${r.unread > 0 ? "font-bold text-[var(--primary)]" : "text-[var(--muted)]"}`}>{r.time}</span>
                {r.unread > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--primary)] px-[5px] text-[11px] font-extrabold text-[var(--primary-foreground)]">
                    {r.unread > 99 ? "99+" : r.unread}
                  </span>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
