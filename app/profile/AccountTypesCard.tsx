"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Badge, Card, SectionHeader } from "@/components/ui";
import type { User } from "@/lib/api-types";
import { setAccountTypeAction } from "@/app/tractor/actions";

type Flag = "is_farmer" | "is_seller" | "is_tractor_owner" | "is_operator";

/**
 * Profile → Hesab növləri, as in the app (features/tractor/account_types_card):
 * which sides of Fermachi this account is on. Owner and operator need an
 * admin's approval, so each shows where it stands and links to its setup.
 */
export function AccountTypesCard({ user }: { user: User }) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState<Flag | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const values: Record<Flag, boolean> = {
    is_farmer: !!user.is_farmer,
    is_seller: !!user.is_seller,
    is_tractor_owner: !!user.is_tractor_owner,
    is_operator: !!user.is_operator,
  };

  function toggle(flag: Flag, on: boolean) {
    if (!Object.values({ ...values, [flag]: on }).includes(true)) {
      setError(t.accountTypes.atLeastOne);
      return;
    }
    setError(null);
    setBusy(flag);
    start(async () => {
      const r = await setAccountTypeAction(flag, on);
      setBusy(null);
      if (!r.ok) return setError(r.message);
      // Switching on a side that needs approval goes straight to its setup.
      if (on && flag === "is_tractor_owner" && !["approved", "pending"].includes(r.ownerStatus ?? "")) return router.push("/tractor/owner");
      if (on && flag === "is_operator" && !["approved", "pending"].includes(r.operatorStatus ?? "")) return router.push("/tractor/operator");
      router.refresh();
    });
  }

  // An owner who drives their own tractor got the operator side with the
  // same form and review: one row, not two.
  const drivesSelf = !!user.is_tractor_owner && !!user.owner_profile?.drives_self;
  const all: { flag: Flag; title: string; desc: string; status?: string; reason?: string | null; href?: string }[] = [
    { flag: "is_farmer", title: t.wizard.roleFarmer, desc: t.wizard.roleFarmerDesc },
    { flag: "is_seller", title: t.wizard.roleSupplier, desc: t.wizard.roleSupplierDesc },
    {
      flag: "is_tractor_owner",
      title: t.wizard.roleOwner,
      desc: t.wizard.roleOwnerDesc,
      status: user.owner_status ?? "none",
      reason: user.owner_rejection_reason,
      href: "/tractor/owner",
    },
    {
      flag: "is_operator",
      title: t.wizard.roleOperator,
      desc: t.wizard.roleOperatorDesc,
      status: user.operator_status ?? "none",
      reason: user.operator_rejection_reason,
      href: "/tractor/operator",
    },
  ];
  const rows = drivesSelf ? all.filter((r) => r.flag !== "is_operator") : all;

  return (
    <Card className="p-4">
      <SectionHeader title={t.accountTypes.title} />
      <p className="-mt-1 mb-2 text-sm text-[var(--muted)]">{t.accountTypes.hint}</p>
      <ul className="divide-y divide-[var(--border)]">
        {rows.map((r) => {
          const on = values[r.flag];
          return (
            <li key={r.flag} className="py-3">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{r.title}</div>
                  <div className="text-sm text-[var(--muted)]">{r.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={r.title}
                  disabled={busy !== null}
                  onClick={() => toggle(r.flag, !on)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${on ? "bg-[var(--primary)]" : "bg-[var(--border)]"}`}
                >
                  <span
                    className={`absolute top-0.5 h-6 w-6 rounded-full bg-[var(--card)] shadow transition-[left] ${on ? "left-[22px]" : "left-0.5"}`}
                  />
                </button>
              </div>
              {on && r.status && r.href && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <StatusBadge status={r.status} />
                  {r.flag === "is_tractor_owner" && drivesSelf && (
                    <span className="text-[var(--muted)]">· {t.accountTypes.drivesSelf}</span>
                  )}
                  {r.status === "rejected" && r.reason && (
                    <span className="text-[var(--muted)]">{t.accountTypes.reason(r.reason)}</span>
                  )}
                  <Link href={r.href} className="ml-auto font-semibold text-[var(--primary)]">
                    {r.status === "none" || r.status === "rejected" ? t.accountTypes.complete : t.accountTypes.edit}
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const t = useT();
  const a = t.accountTypes;
  if (status === "approved") return <Badge tone="green">{a.statusApproved}</Badge>;
  if (status === "pending") return <Badge tone="amber">{a.statusPending}</Badge>;
  if (status === "rejected") return <Badge tone="red">{a.statusRejected}</Badge>;
  return <Badge tone="gray">{a.statusNone}</Badge>;
}
