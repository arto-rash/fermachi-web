"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { SearchSelect } from "@/components/SearchSelect";
import { Sheet } from "@/components/Sheet";
import { Card, CardHeader, Icon } from "@/components/ui";
import { changeStatusAction, paymentReceivedAction, type AdminJobStatus } from "../actions";

const TARGETS: AdminJobStatus[] = ["open", "ready", "in_progress", "completed", "cancelled"];

/**
 * "Statusu dəyiş" on a tractor job (FLOWS.md "Traktor işi" → Admin): any
 * stage, with a required note both sides see. The server says no to a move
 * that can't happen (the same stage, no taker yet); its message shows here.
 */
export function StatusCard({ bookingId }: { bookingId: number }) {
  const t = useT();
  const e = t.adminEdit;
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  function save() {
    setError(null);
    setDone(false);
    start(async () => {
      const r = await changeStatusAction(bookingId, status as AdminJobStatus, note.trim());
      if (!r.ok) return setError(r.message);
      setNote("");
      setStatus("");
      setDone(true);
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader title={e.statusTitle} />
      <div className="space-y-3 p-5">
        <div>
          <span className="mb-1 block text-sm font-semibold">{e.statusPick}</span>
          <SearchSelect
            value={status}
            onChange={setStatus}
            placeholder={t.common.choose}
            ariaLabel={e.statusPick}
            options={TARGETS.map((s) => ({ value: s, label: e.statusOption[s] }))}
          />
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{e.note}</span>
          <textarea
            className="input min-h-[80px]"
            value={note}
            maxLength={500}
            placeholder={e.notePlaceholder}
            onChange={(ev) => setNote(ev.target.value)}
          />
        </label>
        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        {done && <p className="text-sm text-[var(--green)]">{t.adminTractor.saved}</p>}
        <button
          type="button"
          disabled={pending || !status || !note.trim()}
          onClick={save}
          className="btn btn-primary w-full justify-center disabled:opacity-50"
        >
          <Icon name="swap" size={18} />
          {e.statusSave}
        </button>
      </div>
    </Card>
  );
}

/** "Ödəniş alındı": a bank transfer is on our account; asks once before it moves the job. */
export function PaymentReceivedButton({ paymentId, small = false }: { paymentId: number; small?: boolean }) {
  const t = useT();
  const e = t.adminEdit;
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function receive() {
    setError(null);
    start(async () => {
      const r = await paymentReceivedAction(paymentId);
      if (!r.ok) return setError(r.message);
      setConfirm(false);
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" onClick={() => setConfirm(true)} className={`btn btn-primary ${small ? "btn-sm" : ""}`}>
        <Icon name="checkCircle" size={small ? 16 : 18} />
        {e.received}
      </button>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title={e.received}>
        <p className="text-sm text-[var(--muted)]">{e.receivedConfirm}</p>
        {error && <p className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => setConfirm(false)} className="btn btn-outline flex-1 justify-center">
            {t.common.cancel}
          </button>
          <button type="button" disabled={pending} onClick={receive} className="btn btn-primary flex-1 justify-center disabled:opacity-50">
            {e.received}
          </button>
        </div>
      </Sheet>
    </>
  );
}
