import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui";

/**
 * The app's home card (weather, auctions, news): a 44px soft-green icon tile,
 * a bold title and a muted line, and a chevron. The whole card is the target.
 */
export function HomeCard({
  icon,
  title,
  subtitle,
  href,
  onClick,
  lines = 1,
}: {
  icon: IconName;
  title: ReactNode;
  subtitle: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Subtitle lines before it truncates (weather advice gets two). */
  lines?: 1 | 2;
}) {
  const body = (
    <span className="flex h-full items-center gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 text-left shadow-[var(--shadow-card)]">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[var(--primary-soft)] text-[var(--primary)]">
        <Icon name={icon} size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-extrabold">{title}</span>
        <span className={`mt-0.5 text-[13px] text-[var(--muted)] ${lines === 2 ? "line-clamp-2" : "block truncate"}`}>
          {subtitle}
        </span>
      </span>
      <Icon name="chevronForward" size={20} className="shrink-0 text-[var(--muted-soft)]" />
    </span>
  );
  const cls = "block h-full transition-transform duration-150 active:scale-[0.97]";
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={`${cls} w-full`}>
      {body}
    </button>
  );
}
