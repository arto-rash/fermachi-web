"use client";

import { useState } from "react";
import { Icon } from "@/components/ui";

/**
 * A news photo from the publisher's own site. Plain <img> on purpose (their
 * hosts would need next/image config); if it fails to load, a soft tile with
 * the news icon stands in rather than a broken image.
 */
export function NewsImage({
  src,
  className = "",
  eager = false,
}: {
  src?: string | null;
  className?: string;
  /** Above the fold (the front page): load straight away, not lazily. */
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={`grid place-items-center bg-[var(--primary-soft)] text-[var(--primary)] ${className}`}>
        <Icon name="news" size={28} />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading={eager ? "eager" : "lazy"} onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
