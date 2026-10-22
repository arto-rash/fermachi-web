"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Sheet } from "@/components/Sheet";
import { Card, Icon, Tag } from "@/components/ui";
import { PHOTOS } from "@/lib/photos";
import { roleOf, type Role } from "@/lib/role";
import type { User } from "@/lib/api-types";
import { setRoleAction } from "@/app/tractor/actions";

/**
 * Profil → Rolum: one role per account (lib/role.ts), shown with where its
 * approval stands, and "Dəyiş" to switch: Fermer or Traktor sahibi (owner and
 * driver are one tractor side in the app; sign-up still asks which).
 * MARKET (disabled): the supplier (Təchizatçı) toggle was here.
 */
export function AccountTypesCard({ user }: { user: User }) {
  const t = useT();
  const z = t.simple;
  const router = useRouter();
  const role = roleOf(user);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Role>(role);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const ROLES: { key: Role; title: string; desc: string; photo: string }[] = [
    { key: "farmer", title: z.roleFarmer, desc: z.roleFarmerSub, photo: PHOTOS.hands },
    { key: "owner", title: z.roleOwner, desc: z.roleOwnerSub, photo: PHOTOS.plough },
  ];
  const current = ROLES.find((r) => r.key === role)!;
  // Either form approved counts (an account that signed up as a driver).
  const status =
    role !== "owner"
      ? null
      : [user.owner_status, user.operator_status].includes("approved")
        ? "approved"
        : [user.owner_status, user.operator_status].includes("pending")
          ? "pending"
          : user.owner_status;
  const reason = role === "owner" ? user.owner_rejection_reason || user.operator_rejection_reason : null;
  const setup = "/tractor/owner";
  const drivesSelf = role === "owner" && !!user.owner_profile?.drives_self;

  function save() {
    if (picked === role) return setOpen(false);
    setError(null);
    start(async () => {
      const r = await setRoleAction(picked);
      if (!r.ok) return setError(r.message);
      setOpen(false);
      // A new tractor owner finishes their setup first (an admin checks it).
      const either = [r.ownerStatus, r.operatorStatus];
      if (picked === "owner" && !either.includes("approved") && !either.includes("pending")) return router.push("/tractor/owner");
      router.push("/");
      router.refresh();
    });
  }

  return (
    <>
      <Card className="p-3.5">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.photo} alt="" className="h-12 w-12 shrink-0 rounded-[14px] object-cover" />
          {/* As in the app: the role and what it means; "Rolum" is the section label above. */}
          <div className="min-w-0 flex-1">
            <div className="text-[16px] font-extrabold">
              {current.title}
              {drivesSelf && <span className="text-sm font-semibold text-[var(--muted)]"> · {t.accountTypes.drivesSelf}</span>}
            </div>
            <div className="truncate text-sm text-[var(--muted)]">{current.desc}</div>
          </div>
          <button type="button" onClick={() => { setPicked(role); setOpen(true); }} className="shrink-0 px-2 py-2 text-sm font-bold text-[var(--primary)]">
            {z.change}
          </button>
        </div>
        {status && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
            <StatusBadge status={status} />
            {status === "rejected" && reason && <span className="text-[var(--muted)]">{t.accountTypes.reason(reason)}</span>}
            <Link href={setup} className="ml-auto font-semibold text-[var(--primary)]">
              {status === "none" || status === "rejected" ? t.accountTypes.complete : t.accountTypes.edit}
            </Link>
          </div>
        )}
      </Card>

      <Sheet open={open} onClose={() => setOpen(false)} title={z.whoAreYou}>
        <div className="space-y-2.5">
          {ROLES.map((r) => (
            <button
              key={r.key}
              type="button"
              aria-pressed={picked === r.key}
              onClick={() => setPicked(r.key)}
              className={`card flex w-full items-center gap-3 p-3 text-left ${picked === r.key ? "ring-2 ring-[var(--primary)] border-[var(--primary)]" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.photo} alt="" className="h-12 w-12 shrink-0 rounded-[14px] object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-extrabold">{r.title}</span>
                <span className="block text-sm text-[var(--muted)]">{r.desc}</span>
              </span>
              <Icon name={picked === r.key ? "radioOn" : "radioOff"} size={22} className={picked === r.key ? "text-[var(--primary)]" : "text-[var(--muted)]"} />
            </button>
          ))}
          {picked !== role && <p className="text-sm text-[var(--muted)]">{z.switchHint}</p>}
          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
          <button type="button" disabled={pending} onClick={save} className="btn btn-primary w-full justify-center disabled:opacity-50">
            {picked === role ? t.common.cancel : z.switchTo(ROLES.find((r) => r.key === picked)!.title)}
          </button>
        </div>
      </Sheet>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const t = useT();
  const a = t.accountTypes;
  if (status === "approved") return <Tag tone="ok">{a.statusApproved}</Tag>;
  if (status === "pending") return <Tag tone="warn">{t.tarla.checking}</Tag>;
  if (status === "rejected") return <Tag tone="warn">{a.statusRejected}</Tag>;
  return <Tag>{a.statusNone}</Tag>;
}
