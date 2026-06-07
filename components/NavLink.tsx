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
      className={`flex items-center gap-3 px-3 py-3 rounded-xl text-[15px] font-medium transition-colors active:scale-[0.99] ${
        active
          ? "bg-[#eaf2e6] text-[var(--primary)]"
          : "text-[var(--foreground)] hover:bg-[#f0f3ec]"
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}
