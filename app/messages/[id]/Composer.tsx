"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { sendMessageAction } from "../actions";

export function Composer({ conversationId }: { conversationId: number }) {
  const t = useT();
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  function submit() {
    const body = draft.trim();
    if (!body || pending) return;
    setError(null);
    start(async () => {
      const res = await sendMessageAction(conversationId, body);
      if (res.ok) {
        setDraft("");
        router.refresh();
        inputRef.current?.focus();
      } else if (res.message) {
        setError(res.message);
      }
    });
  }

  return (
    <div className="border-t border-[var(--border)] p-3">
      {error && <div className="text-xs text-[var(--danger)] mb-2 px-1">{error}</div>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-end gap-2"
      >
        {/* text-base on small screens: below 16px iOS Safari auto-zooms on
            focus, which is what shoves the input under the keyboard. */}
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          placeholder={t.messages.composerPlaceholder}
          className="flex-1 resize-none rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] max-h-32"
        />
        <button
          type="submit"
          disabled={!draft.trim() || pending}
          className="btn btn-primary disabled:opacity-50 shrink-0"
        >
          {pending ? t.messages.sending : t.messages.send}
        </button>
      </form>
    </div>
  );
}
