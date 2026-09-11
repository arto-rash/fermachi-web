"use client";

import { useT } from "./LocaleProvider";
import { tLotGrade } from "@/lib/i18n";
import type { LotGrade } from "@/lib/api-types";

const TONE: Record<LotGrade, string> = {
  reparable: "badge-green",
  parts: "badge-amber",
  scrap: "badge-gray",
};

/**
 * What the lot is worth buying for, said up front. A farmer, a parts dealer
 * and a scrap yard are three different buyers, and only one of them wants any
 * given lot.
 */
export function LotGradeBadge({ grade }: { grade?: LotGrade | null }) {
  const t = useT();
  if (!grade) return null;

  return <span className={`badge ${TONE[grade]}`}>{tLotGrade(t, grade)}</span>;
}
