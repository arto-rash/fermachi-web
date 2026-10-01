"use client";

import { type ChangeEvent, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import { sendMessageAction, uploadMessageImageAction } from "../actions";

export function Composer({ conversationId }: { conversationId: number }) {
  const t = useT();
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    start(async () => {
      const res = await uploadMessageImageAction(fd);
      setUploading(false);
      if (res.ok) setAttachment(res.url);
      else if (res.message) setError(res.message);
    });
  }

  function submit() {
    const body = draft.trim();
    if ((!body && !attachment) || pending || uploading) return;
    setError(null);
    start(async () => {
      const res = await sendMessageAction(conversationId, body, attachment);
      if (res.ok) {
        setDraft("");
        setAttachment(null);
        router.refresh();
        inputRef.current?.focus();
      } else if (res.message) {
        setError(res.message);
      }
    });
  }

  return (
    <div className="shrink-0 border-t border-[var(--border)] bg-[var(--card)] px-3 pb-[max(8px,env(safe-area-inset-bottom))] pt-3">
      {error && <div className="text-xs text-[var(--danger)] mb-2 px-1">{error}</div>}
      {(attachment || uploading) && (
        <div className="mb-2 flex">
          <div className="relative">
            {attachment ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={attachment} alt="" className="h-20 w-20 rounded-lg object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-[var(--border-soft)] text-xs text-[var(--muted)]">…</div>
            )}
            {attachment && (
              <button
                type="button"
                onClick={() => setAttachment(null)}
                aria-label="Remove"
                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--foreground)] text-xs text-[var(--background)]"
              >
                ×
              </button>
            )}
          </div>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-end gap-2"
      >
        <input ref={fileRef} type="file" accept="image/*" onChange={onPickFile} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          aria-label={t.messages.attachImage}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--background)] text-[var(--muted)] disabled:opacity-50"
        >
          <Icon name="image" size={20} />
        </button>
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
          className="max-h-32 min-h-11 flex-1 resize-none rounded-[22px] border border-[var(--border)] bg-[var(--background)] px-4 py-2.5 text-base focus:border-[var(--primary)] focus:outline-none sm:text-sm"
        />
        <button
          type="submit"
          disabled={(!draft.trim() && !attachment) || pending || uploading}
          aria-label={t.messages.send}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-40"
        >
          {pending ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Icon name="send" size={18} />
          )}
        </button>
      </form>
    </div>
  );
}
