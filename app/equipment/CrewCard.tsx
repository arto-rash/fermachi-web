"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Avatar, Card, Icon } from "@/components/ui";
import type { CrewList, CrewMember } from "@/lib/api-types";
import { leaveEquipmentAction } from "./actions";
import { CrewSheet, showPhone } from "./CrewSheet";

/** A company's operators on Traktorlarım: tap a row to edit, or add one. */
export function CrewCard({ crew }: { crew: CrewList }) {
  const t = useT();
  const c = t.crew;
  const [editing, setEditing] = useState<CrewMember | null>(null);
  const [adding, setAdding] = useState(false);
  const total = crew.tractors.length;
  const ids = new Set(crew.tractors.map((x) => x.id));

  return (
    <Card className="mb-4 p-4">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-extrabold">{c.title}</h2>
      </div>
      {crew.data.length === 0 ? (
        <p className="mb-2 text-sm text-[var(--muted)]">{c.empty}</p>
      ) : (
        <ul className="mb-2 divide-y divide-[var(--border)]">
          {crew.data.map((m) => {
            const n = m.equipment_ids.filter((id) => ids.has(id)).length;
            return (
              <li key={m.id}>
                <button type="button" onClick={() => setEditing(m)} className="press flex min-h-[56px] w-full items-center gap-3 py-2 text-left">
                  <Avatar name={m.name} src={m.avatar_url} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{m.name}</span>
                    <span className="block truncate text-[13px] text-[var(--muted)]">
                      {[showPhone(m.phone), total > 0 && n >= total ? c.allTractors : c.tractors(n)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <Icon name="chevronForward" size={18} className="shrink-0 text-[var(--muted)]" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" onClick={() => setAdding(true)} className="btn btn-outline btn-sm">
        <Icon name="plus" size={18} />
        {c.add}
      </button>
      <CrewSheet open={adding} onClose={() => setAdding(false)} tractors={crew.tractors} />
      <CrewSheet open={editing != null} onClose={() => setEditing(null)} tractors={crew.tractors} member={editing} />
    </Card>
  );
}

/** "Təyin et" on one of my tractors: the add sheet with only that tractor ticked. */
export function AssignOperator({ tractorId, tractors }: { tractorId: number; tractors: CrewList["tractors"] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="min-h-11 px-1 text-sm font-bold text-[var(--primary)]">
        {t.crew.assign}
      </button>
      <CrewSheet open={open} onClose={() => setOpen(false)} tractors={tractors} preset={tractorId} />
    </>
  );
}

/** An operator leaves a company tractor. */
export function LeaveTractor({ id }: { id: number }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(t.crew.leaveConfirm)) return;
        start(async () => {
          const r = await leaveEquipmentAction(id);
          if (r.ok) router.refresh();
          else window.alert(r.message);
        });
      }}
      className="btn btn-outline btn-sm disabled:opacity-50"
    >
      {t.crew.leave}
    </button>
  );
}
