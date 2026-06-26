"use client";

import { useEffect, useRef } from "react";

/**
 * The scrollable message area. WhatsApp-style: lands on the latest message on
 * open, and re-pins to the bottom whenever a new message arrives (`bottomKey`
 * changes after a send / router.refresh). Server-rendered bubbles are passed
 * straight through as children.
 */
export function ThreadScroll({
  className,
  bottomKey,
  children,
}: {
  className?: string;
  bottomKey: number | string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [bottomKey]);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
