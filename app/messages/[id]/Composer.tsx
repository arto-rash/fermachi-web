"use client";

import { type ChangeEvent, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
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
    <div className="border-t border-[var(--border)] p-3">
      {error && <div className="text-xs text-[var(--danger)] mb-2 px-1">{error}</div>}
      {(attachment || uploading) && (
        <div className="mb-2 flex">
          <div className="relative">
            {attachment ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={attachment} alt="" className="h-20 w-20 rounded-lg object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-[#eef1ea] text-xs text-[var(--muted)]">…</div>
            )}
            {attachment && (
              <button
                type="button"
                onClick={() => setAttachment(null)}
                aria-label="Remove"
                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--foreground)] text-xs text-white"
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
          className="btn btn-outline shrink-0 disabled:opacity-50"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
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
          className="flex-1 resize-none rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] max-h-32"
        />
        <button
          type="submit"
          disabled={(!draft.trim() && !attachment) || pending || uploading}
          className="btn btn-primary disabled:opacity-50 shrink-0"
        >
          {pending ? t.messages.sending : t.messages.send}
        </button>
      </form>
    </div>
  );
}
