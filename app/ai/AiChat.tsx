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
import { Icon, type IconName } from "@/components/ui";
import { resolveAiLink } from "@/lib/aiLinks";
import { useLocale, useT } from "@/components/LocaleProvider";
import { fmtDate, fmtTime } from "@/lib/format";
import type { AiConversation, AiMessage } from "@/lib/api-types";
import type { AiIntro } from "./intro";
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
  intro,
}: {
  conversations: AiConversation[];
  active: Thread | null;
  /** The empty chat's greeting: first name, first farm, today's weather. */
  intro?: AiIntro;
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
  // Also re-seed when the saved thread for the same chat grows while nothing is
  // streaming here: a chat reopened while its reply was being written gets the
  // reply when the `done` refresh brings it (it used to keep its first render).
  const serverKey = `${active?.id ?? "new"}:${active?.messages?.length ?? 0}`;
  const [seenKey, setSeenKey] = useState(serverKey);
  const [seenId, setSeenId] = useState<number | null>(active?.id ?? null);
  if (seenId !== (active?.id ?? null)) {
    setSeenId(active?.id ?? null);
    setSeenKey(serverKey);
    activeIdRef.current = active?.id ?? null;
    setBubbles(seed(active));
    setError(null);
    setStreaming(false);
  } else if (seenKey !== serverKey && !streaming) {
    setSeenKey(serverKey);
    setBubbles(seed(active));
  }

  // A reopened chat still waiting for its reply: if the realtime `done` never
  // arrives (socket down), pull the saved thread once, like a live send does.
  const waiting = bubbles.some((b) => b.id === PENDING_ID);
  useEffect(() => {
    if (!waiting || !active) return;
    const id = active.id;
    const timer = setTimeout(async () => {
      const messages = await loadThreadAction(id);
      if (activeIdRef.current === id && messages.at(-1)?.role === "assistant") setBubbles(bubblesFromMessages(messages));
    }, REPLY_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [waiting, active]);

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
      if (!d) return;
      if (!cur || d.conversation_id !== cur.convId) {
        // A reply this view isn't streaming (e.g. a chat reopened while its
        // answer was still being written) finished: refresh so the saved
        // thread and the history list replace any stale render.
        if (d.type === "done") router.refresh();
        return;
      }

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

  // A new chat is just the empty welcome: the conversation is created by the
  // first message (send), so clicking "new" never leaves empty chats behind.
  function newChat() {
    clearFallback();
    activeIdRef.current = null;
    streamRef.current = null;
    setBubbles([]);
    setDraft("");
    setAttachment(null);
    setError(null);
    setStreaming(false);
    router.push("/ai");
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

  // Chats that never got a message aren't worth listing (older clients made
  // one per "new chat" click). The rest, newest first, grouped by last activity.
  const groups = groupByDay(
    conversations.filter((c) => c.last_message_at),
    { today: t.ai.historyToday, yesterday: t.ai.historyYesterday, week: t.ai.historyWeek, earlier: t.ai.historyEarlier },
  );
  const empty = bubbles.length === 0;

  return (
    // Full screen on a phone (the tab bar steps aside, see .hide-tab-bar). On a
    // laptop: the history in a soft panel on the left, the chat on the page.
    // Same frame as the Messages split view: two cards of equal height.
    <div className="hide-tab-bar -mx-4 -mb-28 flex h-[calc(100dvh-64px)] min-h-[24rem] overflow-hidden min-[600px]:mx-0 min-[600px]:-mb-8 lg:mb-0 lg:grid lg:h-[calc(100dvh-112px)] lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-5 lg:overflow-visible">
      {/* History */}
      <aside className="hidden min-h-0 flex-col overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] lg:flex">
        <div className="border-b border-[var(--border)] p-3">
          {/* Soft, not the solid glowing primary: send is the screen's main action. */}
          <button
            type="button"
            onClick={newChat}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--primary-soft)] text-[15px] font-bold text-[var(--primary)] transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_16%,var(--primary-soft))] active:scale-[0.99]"
          >
            <Icon name="plus" size={18} /> {t.ai.newChat}
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 pb-3 pt-1" aria-label={t.ai.chatsTitle}>
          {groups.length === 0 ? (
            <div className="px-2 py-6 text-center text-sm text-[var(--muted)]">{t.ai.sidebarEmpty}</div>
          ) : (
            groups.map((g) => (
              <div key={g.label} className="mt-2 first:mt-0">
                <div className="px-2.5 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--muted-soft)]">
                  {g.label}
                </div>
                <ul>
                  {g.items.map((c) => {
                    const isActive = c.id === active?.id;
                    return (
                      <li key={c.id} className="group relative">
                        <Link
                          href={`/ai/${c.id}`}
                          aria-current={isActive ? "page" : undefined}
                          className={`block truncate rounded-[10px] px-2.5 py-2 pr-9 text-sm transition-colors ${
                            isActive
                              ? "bg-[var(--primary-soft)] font-bold text-[var(--primary)]"
                              : "text-[var(--foreground)] hover:bg-[var(--border-soft)]"
                          }`}
                        >
                          {c.title || t.ai.untitled}
                        </Link>
                        <button
                          type="button"
                          onClick={() => remove(c.id)}
                          aria-label={t.ai.delete}
                          title={t.ai.delete}
                          className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-[var(--muted)] opacity-0 transition hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] focus:opacity-100 group-hover:opacity-100"
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </nav>
      </aside>

      {/* Thread */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:rounded-[20px] lg:border lg:border-[var(--border)] lg:bg-[var(--card)] lg:shadow-[var(--shadow-card)]">
        {/* Laptop: the chat's own header, as in Messages. */}
        <div className="hidden min-h-12 shrink-0 items-center gap-2.5 border-b border-[var(--border)] px-4 lg:flex">
          <AiMark size={28} />
          <span className="min-w-0 truncate text-[15px] font-bold">
            {active ? active.title || t.ai.untitled : t.ai.title}
          </span>
        </div>
        {/* Phone: new-chat / list shortcut */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 lg:hidden">
          <Link href="/ai" className="flex min-h-11 items-center text-sm font-semibold text-[var(--muted)]">
            {t.ai.chatsTitle}
          </Link>
          <button
            type="button"
            onClick={newChat}
            disabled={pendingNav}
            className="flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--primary)] disabled:opacity-50"
          >
            <Icon name="plus" size={18} /> {t.ai.newChat}
          </button>
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-[var(--background)] p-4">
          {empty ? (
            <Welcome intro={intro} onPick={(text) => void send(text)}>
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
                floating={empty}
              />
            </Welcome>
          ) : (
            <div className="mx-auto max-w-3xl space-y-2">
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
                        <div key={`day-${k}`} className="flex justify-center py-1">
                          <span className="rounded-full bg-[var(--border-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--muted)]">{label}</span>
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
            <div className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] rounded-lg px-3 py-2">
              {error}
            </div>
          </div>
        )}

        {/* Once the chat has started, the input sits at the bottom. */}
        {!empty && (
          <>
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
              floating={false}
            />
            {/* AI answers can be wrong — a quiet reminder under the composer (#8). */}
            <div className="bg-[var(--card)] px-4 pb-2 text-center text-xs text-[var(--muted)]">{t.ai.disclaimer}</div>
          </>
        )}
      </section>

      {/* Paywall once the free monthly quota is spent (#32). */}
      {paywall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[var(--card)] p-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--primary-soft)]">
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

const PENDING_ID = "pending-reply";
/** How long after a question a missing answer still counts as "being written". */
const PENDING_WINDOW_MS = 2 * 60_000;

function seed(active: Thread | null): Bubble[] {
  if (!active) return [];
  const messages = active.messages ?? [];
  const bubbles = bubblesFromMessages(messages);
  // The question was asked moments ago and has no answer yet: the reply is
  // still being written on the server, so show the thinking bubble.
  const last = messages.at(-1);
  const age = last?.created_at ? Date.now() - Date.parse(last.created_at) : Infinity;
  if (last?.role === "user" && age < PENDING_WINDOW_MS) {
    bubbles.push({ id: PENDING_ID, role: "assistant", content: "", created_at: null, streaming: true });
  }
  return bubbles;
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
    // The Messages bubble: green and mine on the right, card-coloured on the
    // left beside the FermachiAI mark; the corner on the speaker's side is tight.
    <div className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && <AiMark size={28} />}
      <div
        className={`max-w-[78%] rounded-[14px] px-[13px] py-[9px] text-[15px] ${
          mine
            ? "rounded-br-[4px] bg-[var(--primary)] text-[var(--primary-foreground)]"
            : "rounded-bl-[4px] border border-[var(--border)] bg-[var(--card)]"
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
            className={`mt-0.5 text-right text-[10px] ${mine ? "opacity-70" : "text-[var(--muted)]"}`}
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

/** FermachiAI's mark: a green sparkles circle (not a person's avatar). */
function AiMark({ size }: { size: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon name="sparkles" filled size={Math.round(size * 0.55)} />
    </span>
  );
}

/** Bucket chats by last activity: today, yesterday, the past week, earlier. */
function groupByDay(
  items: AiConversation[],
  labels: { today: string; yesterday: string; week: string; earlier: string },
): { label: string; items: AiConversation[] }[] {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const day = 86_400_000;
  const order = [labels.today, labels.yesterday, labels.week, labels.earlier];
  const buckets = new Map<string, AiConversation[]>(order.map((l) => [l, []]));
  const at = (c: AiConversation) => +new Date(c.last_message_at ?? c.created_at);
  for (const c of [...items].sort((x, y) => at(y) - at(x))) {
    const ts = at(c);
    const label =
      ts >= +start ? labels.today : ts >= +start - day ? labels.yesterday : ts >= +start - 6 * day ? labels.week : labels.earlier;
    buckets.get(label)!.push(c);
  }
  return order.filter((l) => buckets.get(l)!.length > 0).map((l) => ({ label: l, items: buckets.get(l)! }));
}

const WEATHER_ICON: Record<NonNullable<AiIntro["weather"]>["condition"], IconName> = {
  clear: "sun",
  partly_cloudy: "partlySunny",
  cloudy: "cloud",
  rain: "rain",
  storm: "storm",
  snow: "snow",
  fog: "cloud",
};

/**
 * The empty chat: a personal greeting with the farm under it, the input right
 * there, and four topic cards. When today's forecast carries advice, one card
 * asks about it.
 */
function Welcome({ intro, onPick, children }: { intro?: AiIntro; onPick: (text: string) => void; children: React.ReactNode }) {
  const t = useT();
  const cards: { icon: IconName; label: string; text: string; ask: string; tone: string }[] = [
    { icon: "leaf", label: t.ai.topicFertilizer, text: t.ai.example1, ask: t.ai.example1, tone: "green" },
    { icon: "bug", label: t.ai.topicDisease, text: t.ai.example2, ask: t.ai.example2, tone: "amber" },
    { icon: "water", label: t.ai.topicIrrigation, text: t.ai.example4, ask: t.ai.example4, tone: "blue" },
    intro?.weather
      ? {
          icon: WEATHER_ICON[intro.weather.condition] ?? "cloud",
          label: t.ai.topicToday,
          text: intro.weather.advice,
          ask: t.ai.weatherPrompt(intro.weather.advice),
          tone: "blue",
        }
      : { icon: "calendar", label: t.ai.topicPlanting, text: t.ai.example3, ask: t.ai.example3, tone: "green" },
  ];
  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center py-4">
      <div className="text-center">
        <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
          <Icon name="sparkles" filled size={24} />
        </span>
        <h2 className="text-[26px] font-extrabold leading-tight lg:text-[30px]">
          {intro?.name ? t.ai.greeting(intro.name) : t.ai.greetingAnon}
        </h2>
        <p className="mt-1.5 text-[15px] text-[var(--muted)]">{intro?.farmLine || t.ai.introShort}</p>
      </div>
      <div className="mt-6">{children}</div>
      <div className="mt-4 grid gap-2.5 min-[480px]:grid-cols-2">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onPick(c.ask)}
            className="group flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-3.5 text-left transition-colors hover:border-[var(--primary)] active:scale-[0.98]"
          >
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]"
              style={{ background: `var(--${c.tone}-soft)`, color: `var(--${c.tone})` }}
            >
              <Icon name={c.icon} size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{c.label}</span>
              <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[var(--muted)]">{c.text}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-[var(--muted)]">{t.ai.disclaimer}</p>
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
  floating = false,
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
  /** The empty chat's big centred input instead of the bottom bar. */
  floating?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div
      className={
        floating
          ? "rounded-[24px] border border-[var(--border)] bg-[var(--card)] p-2 shadow-[var(--shadow-card)] focus-within:border-[var(--primary)]"
          : "border-t border-[var(--border)] bg-[var(--card)] px-3 pt-3 pb-1"
      }
    >
      <div className="max-w-3xl mx-auto">
        {(attachment || uploading) && (
          <div className="mb-2 relative inline-block">
            <div className="w-20 h-20 rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--border-soft)] flex items-center justify-center">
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
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--background)] text-[var(--muted)] disabled:opacity-50"
          >
            <Icon name="image" size={20} />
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
            // 44px tall like the buttons beside it, text centred on them. In the
            // floating bar the field has no box of its own, so it needs no inner
            // inset: the gap to the photo button is the only spacing.
            className={`max-h-40 min-h-11 flex-1 resize-none py-2.5 text-base leading-6 focus:outline-none sm:text-sm sm:leading-6 ${
              floating
                ? "bg-transparent px-1.5"
                : "rounded-[22px] border border-[var(--border)] bg-[var(--background)] px-4 focus:border-[var(--primary)]"
            }`}
          />
          <button
            type="submit"
            disabled={!value.trim() || disabled || uploading}
            aria-label={streaming ? sendingLabel : sendLabel}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-40"
          >
            {streaming ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Icon name="send" size={18} />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
