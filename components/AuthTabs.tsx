"use client";

import Link from "next/link";
import { useT } from "@/components/LocaleProvider";

/** Pill segmented switch between /login and /register, same voice as the mobile toggles. */
export function AuthTabs({ active }: { active: "login" | "register" }) {
  const t = useT();
  const cls = (on: boolean) =>
    `flex-1 text-center text-sm font-semibold rounded-full py-2.5 transition-colors ${
      on ? "bg-white text-[var(--primary)] shadow-sm" : "text-[var(--muted)] hover:text-[var(--foreground)]"
    }`;
  return (
    <div className="flex gap-1 p-1 rounded-full bg-[#eef1ea]">
      <Link href="/login" className={cls(active === "login")} aria-current={active === "login" ? "page" : undefined}>
        {t.login.signIn}
      </Link>
      <Link
        href="/register"
        className={cls(active === "register")}
        aria-current={active === "register" ? "page" : undefined}
      >
        {t.login.register}
      </Link>
    </div>
  );
}
