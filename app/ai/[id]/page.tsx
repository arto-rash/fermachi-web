import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api";
import {
  getAiConversation,
  getAiUsage,
  listAiConversations,
  pickArray,
} from "@/lib/services";
import type { AiConversation, AiMessage } from "@/lib/api-types";
import { AiChat } from "../AiChat";

export const dynamic = "force-dynamic";

export default async function AiThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const conversationId = Number(id);
  if (!Number.isFinite(conversationId)) notFound();

  let active: AiConversation;
  let listRes: Awaited<ReturnType<typeof listAiConversations>> | null;
  try {
    [active, listRes] = await Promise.all([
      getAiConversation(conversationId),
      listAiConversations().catch(() => null),
    ]);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  const conversations = listRes ? pickArray(listRes) : [active];
  const messages: AiMessage[] = active.messages ?? [];
  const usage = await getAiUsage().catch(() => null);

  return (
    <AiChat
      conversations={conversations}
      active={{ ...active, messages }}
      usagePercent={usage?.percent ?? null}
    />
  );
}
