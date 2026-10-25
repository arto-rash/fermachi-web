import { Badge } from "@/components/ui";
import type { BadgeTone } from "@/components/StatusBadge";
import type { EquipmentApproval } from "@/lib/api-types";
import type { Dict } from "@/lib/i18n";

const TONE: Record<EquipmentApproval, BadgeTone> = { pending: "amber", approved: "green", rejected: "red" };

/**
 * A tractor's check by the admin (FLOWS.md "Traktor işi" → Tractor approval).
 * The owner's card shows only pending and rejected; `showApproved` is for the
 * admin, who wants every state.
 */
export function EquipmentApprovalBadge({
  status,
  t,
  showApproved = false,
}: {
  status: EquipmentApproval | null | undefined;
  t: Dict;
  showApproved?: boolean;
}) {
  if (!status || (status === "approved" && !showApproved)) return null;
  const c = t.tractorCheck;
  const label = { pending: c.pending, approved: c.approved, rejected: c.rejected }[status];
  return <Badge tone={TONE[status]}>{label}</Badge>;
}
