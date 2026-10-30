"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Avatar, Badge, Card, Icon } from "@/components/ui";
import type { BadgeTone } from "@/components/StatusBadge";
import { Sheet } from "@/components/Sheet";
import { relative } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { ActionResult } from "@/lib/action-result";
import type { ApprovalState, ApprovalTractor, EquipmentApproval, TractorAccount } from "@/lib/api-types";
import { EquipmentApprovalBadge } from "@/components/EquipmentApproval";
import { tractorLabel, trimNum } from "@/lib/tractor";
import { decideEquipmentAction, decideTractorAction, documentUrlAction, texpasportUrlAction } from "./actions";

const TONE: Record<ApprovalState, BadgeTone> = { none: "gray", pending: "amber", approved: "green", rejected: "red" };

/**
 * One account's tractor side as an admin reviews it: the owner's company and
 * VÖEN, the operator's licence and machines, and approve / reject (with a
 * reason the member sees) for whichever is waiting. Used by the approvals
 * queue and the user page.
 */
export function TractorAccountCard({
  account: a,
  linkUser = true,
  showTractors = true,
}: {
  account: TractorAccount;
  linkUser?: boolean;
  /** The user page lists the tractors in its own section. */
  showTractors?: boolean;
}) {
  const t = useT();
  const A = t.adminTractor;
  const s = t.accountTypes;
  const { locale } = useLocale();
  const status = (x: ApprovalState) =>
    ({ none: s.statusNone, pending: s.statusPending, approved: s.statusApproved, rejected: s.statusRejected })[x];
  const u = a.user;
  const profile = a.operator?.profile;
  const tractors = a.tractor_list ?? a.owner?.tractor_list ?? [];

  const head = (
    <div className="flex items-center gap-3">
      <Avatar name={u.name} src={u.avatar_url} size={44} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold">{u.name}</div>
        <div className="truncate text-sm text-[var(--muted)]">{u.phone ?? u.email}</div>
      </div>
      {a.tractor_strikes > 0 && (
        <Badge tone="red">
          {A.strikes}: {a.tractor_strikes}
        </Badge>
      )}
    </div>
  );

  return (
    <Card className="space-y-4 p-4">
      {linkUser ? (
        <Link href={`/admin/users/${u.id}`} className="block hover:opacity-80">
          {head}
        </Link>
      ) : (
        head
      )}

      {a.owner && (
        <Side
          title={A.owner}
          badge={<Badge tone={TONE[a.owner.status]}>{status(a.owner.status)}</Badge>}
          rows={[
            [A.kind, a.owner.kind === "person" ? t.ownerSetup.kindPerson : t.ownerSetup.kindCompany],
            ...(a.owner.kind === "person"
              ? ([[A.fin, a.owner.fin ?? "–"]] as [string, string][])
              : ([
                  [A.company, a.owner.business_name ?? "–"],
                  [A.voen, a.owner.voen ?? "–"],
                ] as [string, string][])),
            [A.drivesSelf, a.owner.drives_self ? A.yes : A.no],
            [A.tractors, String(a.owner.tractors)],
          ]}
          extra={showTractors ? <TractorList tractors={tractors} /> : null}
          docs={
            <>
              {a.owner.has_id_document && <DocButton userId={u.id} kind="id" label={A.idDocument} />}
              {a.owner.drives_self && a.operator?.has_licence_document && <DocButton userId={u.id} kind="licence" label={A.licenceDocument} />}
            </>
          }
          since={a.owner.status === "pending" && a.owner.submitted_at ? relative(a.owner.submitted_at, locale) : null}
          reason={a.owner.status === "rejected" ? a.owner.rejection_reason : null}
          actions={
            a.owner.status === "pending" ? (
              <Decide userId={u.id} side="owner" both={a.owner.drives_self && a.operator?.status === "pending"} />
            ) : null
          }
        />
      )}

      {a.operator && (
        <Side
          title={A.operator}
          badge={<Badge tone={TONE[a.operator.status]}>{status(a.operator.status)}</Badge>}
          rows={[
            [A.licenceNumber, profile?.licence_number ?? "–"],
            [A.experience, profile?.experience_years != null ? A.years(profile.experience_years) : "–"],
            [A.machines, (profile?.machine_types ?? []).map((c) => tService(t, c.slug, c.name)).join(", ") || "–"],
            [A.radius, profile ? `${profile.radius_km} km` : "–"],
            [A.minRate, profile?.min_rate_per_ha != null ? `${trimNum(profile.min_rate_per_ha)} ₼/ha` : "–"],
          ]}
          photo={profile?.licence_photo_url ?? null}
          photoLabel={A.licence}
          since={a.operator.status === "pending" && a.operator.submitted_at ? relative(a.operator.submitted_at, locale) : null}
          reason={a.operator.status === "rejected" ? a.operator.rejection_reason : null}
          docs={
            <>
              {/* The ID card is the person's: it stays when the owner side is off. */}
              {!a.owner && a.has_id_document && <DocButton userId={u.id} kind="id" label={A.idDocument} />}
              {!a.owner?.drives_self && a.operator.has_licence_document && <DocButton userId={u.id} kind="licence" label={A.licenceDocument} />}
            </>
          }
          // Sent together with the owner side: decided with it.
          actions={a.operator.status === "pending" && !(a.owner?.drives_self && a.owner.status === "pending") ? <Decide userId={u.id} side="operator" /> : null}
        />
      )}

      {/* An operator-only account can own a tractor too. */}
      {showTractors && !a.owner && tractors.length > 0 && (
        <div className="space-y-2 rounded-xl border border-[var(--border)] p-3">
          <div className="font-semibold">{A.tractors}</div>
          <TractorList tractors={tractors} />
        </div>
      )}
    </Card>
  );
}

function Side({
  title,
  badge,
  rows,
  photo,
  photoLabel,
  since,
  reason,
  actions,
  docs,
  extra,
}: {
  title: string;
  badge: React.ReactNode;
  rows: [string, string][];
  photo?: string | null;
  photoLabel?: string;
  docs?: React.ReactNode;
  extra?: React.ReactNode;
  since: string | null;
  reason: string | null;
  actions: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="space-y-2 rounded-xl border border-[var(--border)] p-3">
      <div className="flex items-center gap-2">
        <span className="flex-1 font-semibold">{title}</span>
        {since && <span className="text-xs text-[var(--muted)]">{t.moderation.submitted(since)}</span>}
        {badge}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-[var(--muted)]">{k}</dt>
            <dd className="min-w-0 break-words font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {extra}
      {photo && (
        <a href={photo} target="_blank" rel="noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt={photoLabel} className="max-h-48 rounded-lg border border-[var(--border)] object-contain" />
        </a>
      )}
      {docs && <div className="flex flex-wrap gap-2">{docs}</div>}
      {reason && <p className="text-sm text-[var(--danger)]">{t.accountTypes.reason(reason)}</p>}
      {actions}
    </div>
  );
}

/** The owner's tractors as entered: photo, make and model, year, power, plate. */
function TractorList({ tractors }: { tractors: ApprovalTractor[] }) {
  const t = useT();
  if (tractors.length === 0) return null;
  return (
    <ul className="space-y-2">
      {tractors.map((e) => (
        <li key={e.id} className="flex gap-3 rounded-lg bg-[var(--border-soft)] p-2.5">
          {e.photo_url ? (
            <a href={e.photo_url} target="_blank" rel="noreferrer" className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.photo_url} alt="" className="h-16 w-16 rounded-md object-cover" />
            </a>
          ) : (
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-md bg-[var(--card)] text-[var(--muted)]">
              <Icon name="tractor" size={26} />
            </span>
          )}
          <div className="min-w-0 flex-1 text-sm">
            <div className="font-bold">{tractorLabel(e)}</div>
            {tractorLabel(e) !== e.name && <div className="text-[var(--muted)]">{e.name}</div>}
            {e.year != null && <div className="text-[var(--muted)]">{e.year}</div>}
            {e.plate_number && (
              <div>
                <span className="text-[var(--muted)]">{t.tractorForm.plate}: </span>
                <span className="font-medium">{e.plate_number}</span>
              </div>
            )}
            {e.serial_number && e.serial_number !== e.plate_number && (
              <div>
                <span className="text-[var(--muted)]">{t.auction.serialNumber}: </span>
                <span className="font-medium">{e.serial_number}</span>
              </div>
            )}
            {e.notes && <p className="mt-1 break-words text-[var(--muted)]">{e.notes}</p>}
            <TractorCheck id={e.id} status={e.approval_status} reason={e.approval_reason} hasTexpasport={e.has_texpasport} hasBack={e.has_texpasport_back} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * One tractor's check: its state, the texpasport, and approve / reject while
 * it waits. Also on the admin user page.
 */
export function TractorCheck({
  id,
  status,
  reason,
  hasTexpasport,
  hasBack,
}: {
  id: number;
  status?: EquipmentApproval | null;
  reason?: string | null;
  hasTexpasport?: boolean;
  hasBack?: boolean;
}) {
  const t = useT();
  const c = t.tractorCheck;
  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <EquipmentApprovalBadge status={status} t={t} showApproved />
        {hasTexpasport ? (
          <DocButton label={c.texpasportFront} open={() => texpasportUrlAction(id)} />
        ) : (
          <span className="text-xs font-semibold text-[var(--amber)]">{c.noTexpasport}</span>
        )}
        {hasBack ? (
          <DocButton label={c.texpasportBack} open={() => texpasportUrlAction(id, "back")} />
        ) : (
          hasTexpasport && <span className="text-xs font-semibold text-[var(--amber)]">{c.noTexpasportBack}</span>
        )}
      </div>
      {status === "rejected" && reason && <p className="text-sm text-[var(--danger)]">{t.accountTypes.reason(reason)}</p>}
      {status === "pending" && <Decide small decide={(d, r) => decideEquipmentAction(id, d, r)} />}
    </div>
  );
}

/** Opens a private document (ID card, licence, texpasport) through a link that expires in minutes. */
function DocButton({
  userId,
  kind,
  label,
  open,
}: {
  userId?: number;
  kind?: "id" | "licence";
  label: string;
  open?: () => Promise<ActionResult & { url?: string }>;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        className="btn btn-outline btn-sm"
        onClick={() =>
          start(async () => {
            const r = open ? await open() : await documentUrlAction(userId!, kind!);
            if (r.ok && r.url) window.open(r.url, "_blank", "noopener");
            else setError(r.ok ? null : r.message);
          })
        }
      >
        <Icon name="doc" size={16} />
        {label}
      </button>
      {error && <span className="text-sm text-[var(--danger)]">{error}</span>}
    </>
  );
}

function Decide({
  userId,
  side,
  both = false,
  decide: custom,
  small = false,
}: {
  /** Inside a tractor row: smaller buttons. */
  small?: boolean;
  userId?: number;
  side?: "owner" | "operator";
  both?: boolean;
  /** Something else to decide (a tractor); defaults to the account side. */
  decide?: (decision: "approve" | "reject", reason?: string) => Promise<ActionResult>;
}) {
  const t = useT();
  const A = t.adminTractor;
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function decide(decision: "approve" | "reject") {
    setError(null);
    start(async () => {
      const why = decision === "reject" ? reason.trim() : undefined;
      const r = custom ? await custom(decision, why) : await decideTractorAction(userId!, side!, decision, why);
      if (!r.ok) return setError(r.message);
      setRejecting(false);
      router.refresh();
    });
  }

  return (
    <div className="flex gap-2 pt-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => setRejecting(true)}
        className={`btn btn-outline shrink-0 justify-center disabled:opacity-50 ${small ? "btn-sm" : ""}`}
      >
        <Icon name="closeCircle" size={18} />
        {A.reject}
      </button>
      <button type="button" disabled={pending} onClick={() => decide("approve")} className={`btn btn-primary min-w-0 flex-1 justify-center whitespace-nowrap disabled:opacity-50 ${small ? "btn-sm" : ""}`}>
        <Icon name="checkCircle" size={18} />
        {both ? A.approveBoth : A.approve}
      </button>
      {error && !rejecting && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <Sheet open={rejecting} onClose={() => setRejecting(false)} title={A.reject}>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{A.rejectReason}</span>
          <textarea
            className="input min-h-[80px]"
            value={reason}
            maxLength={300}
            placeholder={A.rejectPlaceholder}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        {error && <p className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
        <button
          type="button"
          disabled={pending || !reason.trim()}
          onClick={() => decide("reject")}
          className="btn btn-danger mt-4 w-full justify-center disabled:opacity-50"
        >
          {A.reject}
        </button>
      </Sheet>
    </div>
  );
}
