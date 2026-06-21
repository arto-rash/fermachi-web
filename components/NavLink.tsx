"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function NavLink({
  href,
  icon,
  exact = false,
  children,
}: {
  href: string;
  icon?: ReactNode;
  exact?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      data-active={active}
      className={`nav-link flex items-center gap-3 px-3 py-2.5 text-[15px] transition-colors active:scale-[0.99] ${
        active ? "font-semibold" : "font-medium text-[var(--foreground)]"
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}
