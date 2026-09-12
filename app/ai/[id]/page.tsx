import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ApiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import { loginHref } from "@/lib/guest";
import {
  getAiConversation,
  listAiConversations,
  pickArray,
} from "@/lib/services";
import type { AiConversation, AiMessage } from "@/lib/api-types";
import { AiChat } from "../AiChat";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // Not a search result: one visitor's chat thread.
  robots: { index: false, follow: false },
};

export default async function AiThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // A conversation belongs to an account; /ai is where guests are welcome.
  // (This route left the middleware's protected set with the rest of /ai.)
  if (!(await getCurrentUser())) redirect(loginHref(`/ai/${id}`, "ai"));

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

  return <AiChat conversations={conversations} active={{ ...active, messages }} />;
}
