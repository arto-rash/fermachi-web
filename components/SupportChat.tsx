"use client";

import { type ComponentProps, useEffect, useOptimistic, useRef } from "react";
import type { SupportMessage } from "@/lib/api-types";
import type { Locale } from "@/lib/i18n";
import { SupportComposer } from "./SupportComposer";
import { SupportConversation } from "./SupportConversation";

/**
 * The support thread and its composer (member and admin). A sent message shows
 * at once; the server's copy replaces it when the page refreshes. The list
 * keeps to the newest message.
 */
export function SupportChat({
  messages,
  currentUserId,
  emptyText,
  locale,
  composer,
}: {
  messages: SupportMessage[];
  currentUserId: number;
  emptyText: string;
  locale?: Locale;
  /** Leave out when the thread is closed. */
  composer?: Omit<ComponentProps<typeof SupportComposer>, "onSending">;
}) {
  const [shown, addSending] = useOptimistic(messages, (list, m: SupportMessage) => [...list, m]);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = listRef.current?.firstElementChild;
    if (el) el.scrollTop = el.scrollHeight;
  }, [shown.length]);

  return (
    <>
      <div ref={listRef}>
        <SupportConversation messages={shown} currentUserId={currentUserId} emptyText={emptyText} locale={locale} />
      </div>
      {composer && (
        <SupportComposer
          {...composer}
          onSending={(body, attachmentUrl) =>
            addSending({
              id: -Date.now(),
              support_thread_id: 0,
              sender_id: currentUserId,
              body: body || null,
              attachment_url: attachmentUrl,
              created_at: new Date().toISOString(),
            })
          }
        />
      )}
    </>
  );
}
