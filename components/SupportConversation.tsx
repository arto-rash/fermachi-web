import type { SupportMessage } from "@/lib/api-types";
import { fmtTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

/** Presentational message list (server component). Shared by member + admin views. */
export function SupportConversation({
  messages,
  currentUserId,
  emptyText,
  locale,
}: {
  messages: SupportMessage[];
  currentUserId: number;
  emptyText: string;
  locale?: Locale;
}) {
  if (!messages.length) {
    return <div className="py-16 text-center text-sm text-[var(--muted)]">{emptyText}</div>;
  }
  return (
    <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto p-4">
      {messages.map((m) => {
        const mine = m.sender_id === currentUserId;
        return (
          <div key={m.id} className={`flex flex-col ${mine ? "items-end self-end" : "items-start self-start"}`} style={{ maxWidth: "82%" }}>
            <div
              className={`whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${mine ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "bg-[var(--border-soft)] text-[var(--foreground)]"}`}
            >
              {m.attachment_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.attachment_url} alt="" className={`max-w-[220px] rounded-lg ${m.body ? "mb-1.5" : ""}`} />
              )}
              {m.body}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--muted)]">{fmtTime(m.created_at, locale)}</div>
          </div>
        );
      })}
    </div>
  );
}
