"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Avatar, ProgressBar } from "@/components/ui";
import { MiniBot } from "@/components/MiniBot";
import { resolveAiLink } from "@/lib/aiLinks";
import { useLocale, useT } from "@/components/LocaleProvider";
import { fmtDate, fmtTime, relative } from "@/lib/format";
import type { AiConversation, AiMessage } from "@/lib/api-types";
import {
  createConversationAction,
  deleteConversationAction,
  loadThreadAction,
  subscribeAiAction,
  uploadAiImageAction,
} from "./actions";

/** Payload shape of the ai.reply.* events forwarded by RealtimeBridge. */
type AiReplyEvent = {
  conversation_id?: number;
  type?: "delta" | "done" | "error";
  content?: string;
  message_id?: number | null;
  title?: string | null;
  error?: string | null;
};

/** If no ai.reply.done arrives within this long after sending (Reverb down, or a
 * very slow model), pull the persisted thread from the server instead. */
const REPLY_FALLBACK_MS = 40_000;

type Thread = AiConversation & { messages: AiMessage[] };

/** A locally-rendered message: either a persisted AiMessage or a pending stream. */
type Bubble = {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Image attached to a user message (hosted URL). */
  attachment?: string | null;
  created_at: string | null;
  streaming?: boolean;
};

export function AiChat({
  conversations,
  active,
  usagePercent,
}: {
  conversations: AiConversation[];
  active: Thread | null;
  /** Total account credit usage (0–100), or null when unavailable/no limit. */
  usagePercent: number | null;
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();

  const [bubbles, setBubbles] = useState<Bubble[]>(() => seed(active));
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Free AI quota spent (402) → show the subscribe screen; keep the blocked
  // message so we can resend it right after subscribing (#32).
  const [paywall, setPaywall] = useState<{ content: string; img: string | null } | null>(null);
  const [subscribing, setSubscribing] = useState(false);
  const [pendingNav, startNav] = useTransition();

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const activeIdRef = useRef<number | null>(active?.id ?? null);
  // The reply now arrives over WebSocket, decoupled from send(); track which
  // bubble + conversation the in-flight stream belongs to, and the fallback timer.
  const streamRef = useRef<{ bubbleId: string; convId: number } | null>(null);
  const fallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearFallback = useCallback(() => {
    if (fallbackRef.current) {
      clearTimeout(fallbackRef.current);
      fallbackRef.current = null;
    }
  }, []);

  // Arm (or re-arm, on each chunk) the WebSocket-down fallback: pull the saved
  // thread from the server and finalise the bubbles from authoritative data.
  const armFallback = useCallback(
    (convId: number) => {
      clearFallback();
      fallbackRef.current = setTimeout(async () => {
        const messages = await loadThreadAction(convId);
        if (activeIdRef.current !== convId) return;
        setBubbles(bubblesFromMessages(messages));
        setStreaming(false);
        streamRef.current = null;
      }, REPLY_FALLBACK_MS);
    },
    [clearFallback],
  );

  // When the route (active thread) changes, reset to the server-rendered history.
  // React's "adjust state during render" pattern – no effect, no cascading render.
  const [seenId, setSeenId] = useState<number | null>(active?.id ?? null);
  if (seenId !== (active?.id ?? null)) {
    setSeenId(active?.id ?? null);
    activeIdRef.current = active?.id ?? null;
    setBubbles(seed(active));
    setError(null);
    setStreaming(false);
  }

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  useLayoutEffect(() => {
    scrollToBottom();
  }, [bubbles, streaming, scrollToBottom]);

  // Receive the streamed AI reply (forwarded from RealtimeBridge's user channel)
  // and apply it to the in-flight assistant bubble.
  useEffect(() => {
    const onReply = (ev: Event) => {
      const d = (ev as CustomEvent<AiReplyEvent>).detail;
      const cur = streamRef.current;
      if (!cur || !d || d.conversation_id !== cur.convId) return;

      if (d.type === "delta" && typeof d.content === "string") {
        armFallback(cur.convId); // progress: push the fallback timer back
        const chunk = d.content;
        setBubbles((prev) =>
          prev.map((b) => (b.id === cur.bubbleId ? { ...b, content: b.content + chunk } : b)),
        );
      } else if (d.type === "done") {
        clearFallback();
        setBubbles((prev) =>
          prev.map((b) =>
            b.id === cur.bubbleId
              ? { ...b, streaming: false, created_at: new Date().toISOString() }
              : b,
          ),
        );
        setStreaming(false);
        streamRef.current = null;
        router.refresh(); // sync sidebar title / last_message_at
      } else if (d.type === "error") {
        clearFallback();
        setBubbles((prev) => prev.filter((b) => b.id !== cur.bubbleId));
        setError(t.ai.errorSend);
        setStreaming(false);
        streamRef.current = null;
      }
    };
    window.addEventListener("ai:reply", onReply);
    return () => window.removeEventListener("ai:reply", onReply);
  }, [armFallback, clearFallback, router, t]);

  // Drop any pending fallback timer on unmount.
  useEffect(() => clearFallback, [clearFallback]);

  function newChat() {
    startNav(async () => {
      const res = await createConversationAction();
      if (res.ok) router.push(`/ai/${res.id}`);
    });
  }

  function remove(id: number) {
    if (typeof window !== "undefined" && !window.confirm(t.ai.deleteConfirm)) return;
    startNav(async () => {
      await deleteConversationAction(id);
      if (activeIdRef.current === id) router.push("/ai");
      else router.refresh();
    });
  }

  // Upload an attached image; its hosted URL rides along with the next message.
  async function pickImage(file: File) {
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadAiImageAction(fd);
      if (res.ok) setAttachment(res.url);
      else setError(res.message);
    } finally {
      setUploading(false);
    }
  }

  async function send(text: string, image?: string | null) {
    const content = text.trim();
    if (!content || streaming || uploading) return;
    setError(null);
    const img = image !== undefined ? image : attachment;

    // Ensure we have a conversation to post into.
    let convId = activeIdRef.current;
    if (convId == null) {
      const created = await createConversationAction();
      if (!created.ok) {
        setError(created.message || t.ai.errorSend);
        return;
      }
      convId = created.id;
      activeIdRef.current = convId;
      // Move the URL onto the new conversation without unmounting (shallow-ish):
      window.history.replaceState(null, "", `/ai/${convId}`);
    }

    const myId = `u-${Date.now()}`;
    const aiId = `a-${Date.now()}`;
    setDraft("");
    setAttachment(null);
    setBubbles((prev) => [
      ...prev,
      { id: myId, role: "user", content, attachment: img, created_at: new Date().toISOString() },
      { id: aiId, role: "assistant", content: "", created_at: null, streaming: true },
    ]);
    setStreaming(true);
    streamRef.current = { bubbleId: aiId, convId };
    armFallback(convId);

    try {
      // 202: the backend queues the reply. It streams back over WebSocket and is
      // applied by the realtime effect above (with a server-fetch fallback).
      const res = await fetch(`/api/ai/${convId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, attachment_url: img ?? undefined }),
      });
      if (res.status === 402) {
        // Free monthly quota spent → drop the pending bubble and prompt to subscribe.
        clearFallback();
        if (activeIdRef.current === convId) {
          setBubbles((prev) => prev.filter((b) => b.id !== aiId));
          setStreaming(false);
          streamRef.current = null;
        }
        setPaywall({ content, img: img ?? null });
        return;
      }
      if (!res.ok) throw new Error(`status ${res.status}`);
    } catch {
      // The send itself failed (network/backend down): drop the pending bubble,
      // keep the user's message, surface the error.
      clearFallback();
      if (activeIdRef.current === convId) {
        setBubbles((prev) => prev.filter((b) => b.id !== aiId));
        setError(t.ai.errorSend);
        setStreaming(false);
        streamRef.current = null;
      }
    } finally {
      inputRef.current?.focus();
    }
  }

  async function handleSubscribe() {
    if (!paywall || subscribing) return;
    setSubscribing(true);
    const res = await subscribeAiAction();
    setSubscribing(false);
    if (res.ok) {
      const blocked = paywall;
      setPaywall(null);
      void send(blocked.content, blocked.img);
    }
  }

  const sorted = [...conversations].sort(
    (a, b) =>
      (b.last_message_at ? +new Date(b.last_message_at) : +new Date(b.created_at)) -
      (a.last_message_at ? +new Date(a.last_message_at) : +new Date(a.created_at)),
  );

  return (
    <div className="card overflow-hidden flex h-[calc(100dvh-6.5rem)] min-h-[24rem]">
      {/* Sidebar */}
      <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-[var(--border)] bg-[#fafbf8]">
        <div className="p-3 border-b border-[var(--border)]">
          <button
            type="button"
            onClick={newChat}
            disabled={pendingNav}
            className="btn btn-primary btn-block disabled:opacity-50"
          >
            <span className="text-base leading-none">+</span> {t.ai.newChat}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <div className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {t.ai.chatsTitle}
          </div>
          {sorted.length === 0 ? (
            <div className="px-2 py-6 text-sm text-[var(--muted)] text-center">
              {t.ai.sidebarEmpty}
            </div>
          ) : (
            <ul className="space-y-0.5">
              {sorted.map((c) => {
                const isActive = c.id === active?.id;
                return (
                  <li key={c.id} className="group relative">
                    <Link
                      href={`/ai/${c.id}`}
                      className={`block rounded-lg px-3 py-2 pr-9 transition-colors ${
                        isActive
                          ? "bg-[#eaf2e6] text-[var(--primary)]"
                          : "hover:bg-[#f0f3ec]"
                      }`}
                    >
                      <div className="text-sm font-medium truncate">
                        {c.title || t.ai.untitled}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {relative(c.last_message_at ?? c.created_at, locale)}
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => remove(c.id)}
                      aria-label={t.ai.delete}
                      title={t.ai.delete}
                      className="absolute top-1/2 -translate-y-1/2 right-2 w-7 h-7 rounded-md flex items-center justify-center text-[var(--muted)] opacity-0 group-hover:opacity-100 hover:bg-[#fbe1de] hover:text-[var(--danger)] transition"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {typeof usagePercent === "number" && (
          <div className="border-t border-[var(--border)] px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] text-[var(--muted)] mb-1.5">
              <span>{t.ai.usage}</span>
              <span className="tabular-nums">{usagePercent}%</span>
            </div>
            <ProgressBar
              value={usagePercent}
              tone={usagePercent >= 90 ? "danger" : "primary"}
            />
          </div>
        )}
      </aside>

      {/* Thread */}
      <section className="flex-1 flex flex-col min-w-0">
        {/* Mobile: new-chat / list shortcut */}
        <div className="md:hidden flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--border)]">
          <Link href="/ai" className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
            {t.ai.chatsTitle}
          </Link>
          <button
            type="button"
            onClick={newChat}
            disabled={pendingNav}
            className="btn btn-outline btn-sm disabled:opacity-50"
          >
            + {t.ai.newChat}
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5 bg-[#fafbf8]">
          {bubbles.length === 0 ? (
            <EmptyState onPick={(text) => void send(text)} />
          ) : (
            <div className="max-w-3xl mx-auto space-y-4">
              {(() => {
                // Interleave day separators before the first bubble of each day (#9).
                const todayK = new Date().toDateString();
                const yesterdayK = new Date(Date.now() - 86_400_000).toDateString();
                const out: React.ReactNode[] = [];
                let lastDay: string | null = null;
                for (const b of bubbles) {
                  if (b.created_at) {
                    const k = new Date(b.created_at).toDateString();
                    if (k !== lastDay) {
                      const label = k === todayK ? t.messages.today : k === yesterdayK ? t.messages.yesterday : fmtDate(b.created_at, locale);
                      out.push(
                        <div key={`day-${k}`} className="flex justify-center">
                          <span className="rounded-full bg-[#ecedea] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--muted)]">{label}</span>
                        </div>,
                      );
                      lastDay = k;
                    }
                  }
                  out.push(<MessageBubble key={b.id} bubble={b} locale={locale} thinkingLabel={t.ai.thinking} youLabel={t.ai.you} assistantLabel={t.ai.assistant} />);
                }
                return out;
              })()}
            </div>
          )}
        </div>

        {error && (
          <div className="px-4 pt-2 max-w-3xl mx-auto w-full">
            <div className="text-xs text-[var(--danger)] bg-[#fbe1de] rounded-lg px-3 py-2">
              {error}
            </div>
          </div>
        )}

        <Composer
          ref={inputRef}
          value={draft}
          onChange={setDraft}
          onSend={() => void send(draft)}
          disabled={streaming}
          placeholder={t.ai.composerPlaceholder}
          sendLabel={t.ai.send}
          sendingLabel={t.ai.sending}
          streaming={streaming}
          attachment={attachment}
          uploading={uploading}
          onPickFile={pickImage}
          onRemoveImage={() => setAttachment(null)}
          attachLabel={t.ai.attachImage}
        />
        {/* AI answers can be wrong — a quiet reminder under the composer (#8). */}
        <div className="px-4 pb-2 text-center text-xs text-[var(--muted)]">{t.ai.disclaimer}</div>
      </section>

      {/* Paywall once the free monthly quota is spent (#32). */}
      {paywall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#eaf2e6]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
              </svg>
            </div>
            <h3 className="text-lg font-extrabold">{t.ai.paywallTitle}</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">{t.ai.paywallBody}</p>
            <button type="button" onClick={handleSubscribe} disabled={subscribing} className="btn btn-primary mt-4 w-full disabled:opacity-60">
              {t.ai.subscribeCta}
            </button>
            <button type="button" onClick={() => setPaywall(null)} className="mt-2 text-sm text-[var(--muted)] hover:underline">
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function bubblesFromMessages(messages: AiMessage[]): Bubble[] {
  return messages.map((m) => ({
    id: `m-${m.id}`,
    role: m.role,
    content: m.content,
    attachment: m.attachment_url,
    created_at: m.created_at,
  }));
}

function seed(active: Thread | null): Bubble[] {
  return active ? bubblesFromMessages(active.messages ?? []) : [];
}

function MessageBubble({
  bubble,
  locale,
  thinkingLabel,
  youLabel,
  assistantLabel,
}: {
  bubble: Bubble;
  locale: import("@/lib/i18n").Locale;
  thinkingLabel: string;
  youLabel: string;
  assistantLabel: string;
}) {
  const mine = bubble.role === "user";
  const empty = !mine && bubble.content.length === 0;
  return (
    <div className={`flex items-start gap-2.5 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && <Avatar name="AI" color="var(--primary)" size={30} />}
      <div
        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
          mine
            ? "bg-[var(--primary)] text-[var(--primary-foreground)] rounded-br-sm"
            : "bg-white border border-[var(--border)] rounded-bl-sm"
        }`}
      >
        {mine ? (
          <div>
            {bubble.attachment && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={bubble.attachment}
                alt=""
                className="rounded-lg mb-1.5 max-w-[240px] w-full object-cover"
              />
            )}
            {bubble.content && <div className="whitespace-pre-wrap break-words">{bubble.content}</div>}
          </div>
        ) : empty ? (
          <TypingIndicator label={thinkingLabel} />
        ) : (
          <div className="ai-markdown break-words">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{ a: AiLink }}
              // Keep react-markdown's default sanitizing but let our own
              // `fermachi:` in-app links (F1/F2) survive it.
              urlTransform={(url) => (url.startsWith("fermachi:") ? url : defaultUrlTransform(url))}
            >
              {bubble.content}
            </ReactMarkdown>
          </div>
        )}
        {!empty && (
          <div
            className={`text-[10px] mt-1 text-right ${
              mine ? "text-white/70" : "text-[var(--muted)]"
            }`}
          >
            {mine ? `${youLabel} · ` : `${assistantLabel} · `}
            {bubble.created_at ? fmtTime(bubble.created_at, locale) : ""}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Renders a Markdown link from an AI reply. `fermachi:` tokens (F1/F2) become
 * in-app navigation; everything else opens in a new tab.
 */
function AiLink({ href, children }: { href?: string; children?: React.ReactNode }) {
  const inApp = resolveAiLink(href);
  if (inApp) {
    return (
      <Link href={inApp} className="font-semibold text-[var(--primary)] underline">
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-[var(--primary)] underline">
      {children}
    </a>
  );
}

function TypingIndicator({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 text-[var(--muted)]">
      <span className="flex gap-1">
        <Dot delay="0ms" />
        <Dot delay="150ms" />
        <Dot delay="300ms" />
      </span>
      <span className="text-xs">{label}</span>
    </div>
  );
}

function Dot({ delay }: { delay: string }) {
  return (
    <span
      className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] inline-block animate-bounce"
      style={{ animationDelay: delay }}
    />
  );
}

function EmptyState({ onPick }: { onPick: (text: string) => void }) {
  const t = useT();
  const examples = [t.ai.example1, t.ai.example2, t.ai.example3, t.ai.example4];
  return (
    <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto px-2">
      <div
        className="rounded-3xl flex items-center justify-center mb-4 px-5 py-3.5"
        style={{ background: "var(--grad-gold)" }}
      >
        <MiniBot scale={0.9} />
      </div>
      <h2 className="text-xl font-semibold tracking-tight">{t.ai.emptyTitle}</h2>
      <p className="text-sm text-[var(--muted)] mt-2">{t.ai.emptyIntro}</p>
      <div className="mt-6 w-full">
        <div className="text-[11px] uppercase tracking-wider text-[var(--muted)] mb-2">
          {t.ai.examplesTitle}
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          {examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onPick(ex)}
              className="text-left text-sm rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 hover:border-[var(--primary)] hover:bg-[#f3f8f1] transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Composer({
  ref,
  value,
  onChange,
  onSend,
  disabled,
  placeholder,
  sendLabel,
  sendingLabel,
  streaming,
  attachment,
  uploading,
  onPickFile,
  onRemoveImage,
  attachLabel,
}: {
  ref: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled: boolean;
  placeholder: string;
  sendLabel: string;
  sendingLabel: string;
  streaming: boolean;
  attachment: string | null;
  uploading: boolean;
  onPickFile: (file: File) => void;
  onRemoveImage: () => void;
  attachLabel: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="border-t border-[var(--border)] p-3">
      <div className="max-w-3xl mx-auto">
        {(attachment || uploading) && (
          <div className="mb-2 relative inline-block">
            <div className="w-20 h-20 rounded-lg overflow-hidden border border-[var(--border)] bg-[#f0f3ec] flex items-center justify-center">
              {attachment ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={attachment} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="w-5 h-5 rounded-full border-2 border-[var(--primary)] border-t-transparent animate-spin" />
              )}
            </div>
            {attachment && !uploading && (
              <button
                type="button"
                onClick={onRemoveImage}
                aria-label={attachLabel}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center text-xs leading-none"
              >
                ×
              </button>
            )}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
          className="flex items-end gap-2"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onPickFile(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={disabled || uploading}
            aria-label={attachLabel}
            title={attachLabel}
            className="btn btn-outline shrink-0 disabled:opacity-50 px-3"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </button>
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            rows={1}
            placeholder={placeholder}
            className="flex-1 resize-none rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] max-h-40"
          />
          <button
            type="submit"
            disabled={!value.trim() || disabled || uploading}
            className="btn btn-primary disabled:opacity-50 shrink-0"
          >
            {streaming ? sendingLabel : sendLabel}
          </button>
        </form>
      </div>
    </div>
  );
}
