"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Someone is typing: a refresh now could reset what they are writing. */
function isTyping(): boolean {
  const el = document.activeElement;
  return !!el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement).isContentEditable);
}

/** Re-fetches the page's server data on an interval (live dashboards). */
export function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden && !isTyping()) router.refresh();
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
