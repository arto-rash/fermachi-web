import type { Metadata } from "next";
import { getAiPlan, listAiConversations, pickArray } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { AiChat } from "./AiChat";
import { GuestAiPreview } from "./GuestAiPreview";
import { loadAiIntro } from "./intro";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // Not a search result: a chat session, different for every visitor.
  robots: { index: false, follow: true },
};

/**
 * FermachiAI home and new chat (entry points add ?new=1): the welcome with an
 * empty thread. No conversation is created until the first message is sent,
 * so "new chat" never leaves empty chats behind.
 */
export default async function AiPage({ searchParams }: { searchParams: Promise<{ pro?: string }> }) {
  // A signed-out visitor gets a worked example instead of a locked chat, so
  // they can judge the assistant before creating an account.
  const [user, { pro }] = await Promise.all([getCurrentUser(), searchParams]);
  if (!user) return <GuestAiPreview />;

  const [res, intro, plan] = await Promise.all([
    listAiConversations().catch(() => null),
    loadAiIntro(user),
    // Köməkçi needs the free week or Pro; without it the page is the offer.
    getAiPlan().catch(() => null),
  ]);
  const conversations = res ? pickArray(res) : [];

  return <AiChat conversations={conversations} active={null} intro={intro} plan={plan} showPro={pro === "1"} />;
}
