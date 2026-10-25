"use client";

import { type ChangeEvent, useRef, useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { shrinkImage } from "@/lib/image-resize";

type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/**
 * Client composer. The parent passes a bound server action (member send or admin
 * reply) plus an image-upload action. On send the box clears at once and
 * `onSending` shows the message in the thread while the server catches up; a
 * failed send puts the text back. Enter sends only with a real keyboard: on a
 * phone, return is a new line and the button sends. Supports an optional image
 * attachment (#30).
 */
export function SupportComposer({
  action,
  uploadAction,
  placeholder,
  sendLabel,
  attachLabel,
  quickReplies,
  quickRepliesLabel,
  onSending,
}: {
  action: (body: string, attachmentUrl?: string | null) => Promise<void>;
  uploadAction: (formData: FormData) => Promise<UploadResult>;
  placeholder: string;
  sendLabel: string;
  attachLabel: string;
  /** Admin only: stock phrases a tap drops into the box (still editable). */
  quickReplies?: string[];
  quickRepliesLabel?: string;
  /** Shows the message in the thread straight away (inside the send transition). */
  onSending?: (body: string, attachmentUrl: string | null) => void;
}) {
  const t = useT();
  const [body, setBody] = useState("");
  const [error, setError] = useState(false);
  const [attachment, setAttachment] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);

  const insert = (text: string) => {
    setBody((b) => (b.trim() ? `${b.trimEnd()} ${text}` : text));
    boxRef.current?.focus();
  };

  function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    start(async () => {
      try {
        const fd = new FormData();
        fd.append("file", await shrinkImage(file));
        const res = await uploadAction(fd);
        if (res.ok) setAttachment(res.url);
      } catch {
        // A screenshot that is too large must not take the thread down with it.
      } finally {
        setUploading(false);
      }
    });
  }

  const submit = () => {
    const b = body.trim();
    if ((!b && !attachment) || uploading) return;
    const att = attachment;
    setBody("");
    setAttachment(null);
    setError(false);
    start(async () => {
      onSending?.(b, att);
      try {
        await action(b, att);
      } catch {
        setBody(b);
        setAttachment(att);
        setError(true);
      }
    });
  };

  return (
    <div className="border-t p-3">
      {quickReplies && quickReplies.length > 0 && (
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label={quickRepliesLabel}>
          {quickReplies.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => insert(q)}
              className="h-9 shrink-0 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium hover:bg-[var(--border-soft)]"
            >
              {q}
            </button>
          ))}
        </div>
      )}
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
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input ref={fileRef} type="file" accept="image/*" onChange={onPickFile} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          aria-label={attachLabel}
          className="btn btn-outline btn-sm shrink-0 disabled:opacity-50"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        </button>
        <textarea
          ref={boxRef}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            // A phone's return key (and Enter while composing a word) is a new line.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          rows={1}
          className="max-h-40 min-h-[40px] flex-1 resize-none rounded-lg border px-3 py-2 text-sm [field-sizing:content]"
        />
        <button type="submit" disabled={(!body.trim() && !attachment) || uploading} className="btn btn-sm">
          {sendLabel}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-[var(--danger)]">{t.external.somethingWrong}</p>}
    </div>
  );
}
