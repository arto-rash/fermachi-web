"use client";

import { useState, useTransition } from "react";

/**
 * Client composer. The parent passes a bound server action (member send or admin
 * reply); on submit we call it and clear the box. The page revalidates server-side.
 */
export function SupportComposer({
  action,
  placeholder,
  sendLabel,
}: {
  action: (body: string) => Promise<void>;
  placeholder: string;
  sendLabel: string;
}) {
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();

  const submit = () => {
    const b = body.trim();
    if (!b || pending) return;
    start(async () => {
      await action(b);
      setBody("");
    });
  };

  return (
    <form
      className="flex items-end gap-2 border-t p-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={placeholder}
        rows={1}
        className="min-h-[40px] flex-1 resize-none rounded-lg border px-3 py-2 text-sm"
      />
      <button type="submit" disabled={!body.trim() || pending} className="btn btn-sm">
        {sendLabel}
      </button>
    </form>
  );
}
