import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAiConversation, listAiConversations, pickArray } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { AiChat } from "./AiChat";
import { GuestAiPreview } from "./GuestAiPreview";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // Not a search result: a chat session, different for every visitor.
  robots: { index: false, follow: true },
};

export default async function AiPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  // A signed-out visitor gets a worked example instead of a locked chat, so
  // they can judge the assistant before creating an account.
  const user = await getCurrentUser();
  if (!user) return <GuestAiPreview />;

  // FermachiAI entry points land with ?new=1: skip the list and open a fresh
  // chat immediately. Failures fall through to the normal list.
  const { new: startNew } = await searchParams;
  if (startNew === "1") {
    const conv = await createAiConversation().catch(() => null);
    if (conv) redirect(`/ai/${conv.id}`);
  }

  const res = await listAiConversations().catch(() => null);
  const conversations = res ? pickArray(res) : [];

  return <AiChat conversations={conversations} active={null} />;
}
