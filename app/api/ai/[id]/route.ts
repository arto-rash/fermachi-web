import { cookies } from "next/headers";
import { API_BASE, TOKEN_COOKIE } from "@/lib/api";

// Node runtime: this proxy reads the httpOnly auth cookie server-side and
// streams the upstream SSE body straight back to the browser, so the bearer
// token never reaches the client.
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
  try {
    const json = (await req.json()) as { content?: unknown };
    content = typeof json.content === "string" ? json.content.trim() : "";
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
    upstream = await fetch(
      `${API_BASE}/api/ai/conversations/${id}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ content, stream: true }),
        cache: "no-store",
        // @ts-expect-error -- Node fetch needs duplex for streaming bodies; harmless elsewhere.
        duplex: "half",
      },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: `upstream_unreachable: ${(e as Error).message}` }),
      { status: 502, headers: { "Content-Type": "application/json" } },
    );
  }

  // If the upstream failed (e.g. missing AI_API_KEY) it won't return a stream —
  // surface its body/status so the client can show a friendly error.
  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => "");
    return new Response(text || JSON.stringify({ error: "upstream_error" }), {
      status: upstream.ok ? 502 : upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("Content-Type") ?? "application/json",
      },
    });
  }

  // Pipe the SSE stream straight through, unbuffered.
  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
