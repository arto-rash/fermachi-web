import Link from "next/link";
import React from "react";
import { Avatar } from "./ui";
import { NavLink } from "./NavLink";
import { LogoutButton } from "./LogoutButton";
import { LocaleToggle } from "./LocaleToggle";
import { NotificationsBell } from "./NotificationsBell";
import { getT } from "@/lib/locale";
import { listNotifications } from "@/lib/services";
import type { Role, User } from "@/lib/api-types";

const NAV_PATHS: Record<Role, { key: string; href: string; icon: string }[]> = {
  farmer: [
    { key: "dashboard", href: "/farmer", icon: "M3 12 12 3l9 9M5 10v10h14V10" },
    { key: "bookTractor", href: "/farmer/book", icon: "M12 5v14M5 12h14" },
    { key: "myBookings", href: "/farmer/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
    { key: "myFarms", href: "/farmer/farms", icon: "M2 20h20M4 20V10l8-6 8 6v10" },
  ],
  owner: [
    { key: "dashboard", href: "/owner", icon: "M3 12 12 3l9 9M5 10v10h14V10" },
    { key: "fleet", href: "/owner/fleet", icon: "M3 17h13l1-4h4v4M7 17a2 2 0 1 0 0 0M17 17a2 2 0 1 0 0 0" },
    { key: "bookings", href: "/owner/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
  ],
  operator: [
    { key: "today", href: "/operator", icon: "M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" },
    { key: "jobQueue", href: "/operator/jobs", icon: "M4 6h16M4 12h16M4 18h10" },
  ],
  admin: [
    { key: "overview", href: "/admin", icon: "M3 12 12 3l9 9M5 10v10h14V10" },
    { key: "users", href: "/admin/users", icon: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0" },
    { key: "bookings", href: "/admin/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
    { key: "payments", href: "/admin/payments", icon: "M2 9h20M2 14h20M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" },
  ],
};

const ROLE_COLOR: Record<Role, string> = {
  farmer: "#1f6b3a",
  owner: "#19582f",
  operator: "#2c6fb0",
  admin: "#0f1a14",
};

function Icon({ d }: { d: string }) {
  return (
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
      <path d={d} />
    </svg>
  );
}

export async function AppShell({
  role,
  user,
  children,
}: {
  role: Role;
  user: User;
  children: React.ReactNode;
}) {
  const t = await getT();
  const nav = NAV_PATHS[role];

  // Best-effort: failures shouldn't break the shell.
  const notif = await listNotifications().catch(() => ({ data: [], unread_count: 0 }));
  const items = notif.data ?? [];
  const unread = notif.unread_count ?? items.filter((n) => !n.read_at).length;

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 shrink-0 border-r border-[var(--border)] bg-white flex flex-col">
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <Link href="/" className="flex items-center gap-2">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold"
              style={{ background: "var(--primary)" }}
            >
              H
            </span>
            <div>
              <div className="font-semibold leading-tight">{t.brand.name}</div>
              <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider">
                {t.brand.tagline}
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {nav.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              icon={<Icon d={item.icon} />}
              exact={item.href === `/${role}`}
            >
              {(t.nav as Record<string, string>)[item.key] ?? item.key}
            </NavLink>
          ))}
        </nav>

        {user.roles.length > 1 && (
          <div className="px-3 py-3 border-t border-[var(--border)]">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)] px-2 mb-1.5">
              {t.nav.otherRoles}
            </div>
            <div className="grid grid-cols-1 gap-0.5">
              {user.roles
                .filter((r) => r !== role)
                .map((r) => (
                  <Link
                    key={r}
                    href={`/${r}`}
                    className="px-2 py-1.5 rounded-md text-xs text-[var(--muted)] hover:bg-[#f0f3ec]"
                  >
                    {t.role[r]} →
                  </Link>
                ))}
            </div>
          </div>
        )}
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-[var(--border)] bg-white px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="badge badge-green">{t.role[role]}</span>
            <div className="text-sm text-[var(--muted)]">
              {t.common.signedInAs}{" "}
              <span className="text-[var(--foreground)] font-medium">{user.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NotificationsBell initialItems={items} initialUnread={unread} />
            <LocaleToggle />
            <Avatar name={user.name} color={ROLE_COLOR[role]} size={32} />
            <div className="hidden sm:block">
              <div className="text-sm font-medium leading-tight">{user.name}</div>
              <div className="text-[10px] text-[var(--muted)]">
                {user.region ? `${user.region}` : "—"}
                {user.country ? ` · ${user.country.toUpperCase()}` : ""}
              </div>
            </div>
            <LogoutButton label={t.common.signOut} />
          </div>
        </header>

        <main className="flex-1 px-6 py-6 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-[var(--muted)] mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
