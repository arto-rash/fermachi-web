import { getAiUsage, listAiConversations, pickArray } from "@/lib/services";
import { AiChat } from "./AiChat";

export const dynamic = "force-dynamic";

export default async function AiPage() {
  const [res, usage] = await Promise.all([
    listAiConversations().catch(() => null),
    getAiUsage().catch(() => null),
  ]);
  const conversations = res ? pickArray(res) : [];

  return (
    <AiChat
      conversations={conversations}
      active={null}
      usagePercent={usage?.percent ?? null}
    />
  );
}
