"use client";

import { useT } from "./LocaleProvider";
import { tStatus } from "@/lib/i18n";

export type BadgeTone = "green" | "amber" | "red" | "blue" | "gray";

// The app's statusTone (lib/core/theme/tokens.dart), plus the escrow states.
const STATUS_TONE: Record<string, BadgeTone> = {
  completed: "green",
  accepted: "green",
  available: "green",
  paid: "green",
  active: "green",
  pending: "amber",
  in_progress: "amber",
  processing: "amber",
  busy: "amber",
  declined: "red",
  cancelled: "red",
  failed: "red",
  inactive: "red",
  suspended: "red",
  scheduled: "blue",
  maintenance: "blue",
  refunded: "blue",
  held: "blue",
  released: "green",
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const t = useT();
  if (!status) return <span className="badge badge-gray">–</span>;
  const tone = STATUS_TONE[status] ?? "gray";
  return <span className={`badge badge-${tone}`}>{tStatus(t, status)}</span>;
}

/** The tone a status reads in (badges, the order status banner). */
export function statusTone(status: string | null | undefined): BadgeTone {
  return (status && STATUS_TONE[status]) || "gray";
}
