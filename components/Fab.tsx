"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./ui";

/**
 * The create button on phone list screens, bottom-right.
 *
 * Portalled to document.body on purpose: AppShell's content wrapper carries
 * `.animate-rise`, whose fill-mode leaves a transform on the element, and a
 * transformed ancestor becomes the containing block for `position: fixed`. Left
 * inside the page the FAB anchored to the bottom of the scrolling content
 * instead of the viewport and sat below the fold.
 *
 * The `.fab` class hides itself at lg, so it never stacks with the desktop
 * WhatsApp button, and being right-anchored it never meets the tab bar's
 * centred "+".
 */
export function Fab({
  href,
  onClick,
  label,
  icon = "plus",
}: {
  href?: string;
  onClick?: () => void;
  label: string;
  icon?: IconName;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const inner = <Icon name={icon} size={28} strokeWidth={2.2} />;
  const node = href ? (
    <Link href={href} aria-label={label} title={label} className="fab press">
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="fab press">
      {inner}
    </button>
  );
  return createPortal(node, document.body);
}
