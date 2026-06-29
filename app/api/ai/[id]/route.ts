import { cookies } from "next/headers";
import { API_BASE, TOKEN_COOKIE } from "@/lib/api";

// Node runtime: reads the httpOnly auth cookie server-side and forwards the send
// to the backend, so the bearer token never reaches the client. The backend
// returns 202 and generates the reply on its queue; the answer is streamed to the
// browser over Reverb (ai.reply.delta / ai.reply.done), not through this route.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/ai/[id]">) {
  const { id } = await ctx.params;

  const store = await cookies();
  const token = store.get(TOKEN_COOKIE)?.value;
  if (!token) {
    return new Response(JSON.stringify({ error: "unauthenticated" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let content = "";
  let attachmentUrl: string | null = null;
  try {
    const json = (await req.json()) as { content?: unknown; attachment_url?: unknown };
    content = typeof json.content === "string" ? json.content.trim() : "";
    attachmentUrl =
      typeof json.attachment_url === "string" && json.attachment_url ? json.attachment_url : null;
  } catch {
    content = "";
  }
  if (!content) {
    return new Response(JSON.stringify({ error: "empty_content" }), {
      status: 422,
      headers: { "Content-Type": "application/json" },
    });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/api/ai/conversations/${id}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ content, attachment_url: attachmentUrl ?? undefined }),
      cache: "no-store",
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ error: `upstream_unreachable: ${(e as Error).message}` }),
      { status: 502, headers: { "Content-Type": "application/json" } },
    );
  }

  // Relay the backend's response (202 on success) straight through.
  const body = await upstream.text();
  return new Response(body || "{}", {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
    },
  });
}
