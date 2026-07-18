import { redirect } from "next/navigation";
import { createAiConversation, listAiConversations, pickArray } from "@/lib/services";
import { AiChat } from "./AiChat";

export const dynamic = "force-dynamic";

export default async function AiPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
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
