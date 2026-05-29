"use client";

import { useT } from "./LocaleProvider";
import { tStatus } from "@/lib/i18n";

type BadgeTone = "green" | "amber" | "red" | "blue" | "gray";

const STATUS_TONE: Record<string, BadgeTone> = {
  pending: "amber",
  accepted: "blue",
  declined: "red",
  in_progress: "green",
  completed: "gray",
  cancelled: "red",
  available: "green",
  busy: "blue",
  maintenance: "amber",
  inactive: "gray",
  paid: "green",
  refunded: "gray",
  failed: "red",
  held: "blue",
  released: "green",
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const t = useT();
  if (!status) return <span className="badge badge-gray">—</span>;
  const tone = STATUS_TONE[status] ?? "gray";
  return <span className={`badge badge-${tone}`}>{tStatus(t, status)}</span>;
}
