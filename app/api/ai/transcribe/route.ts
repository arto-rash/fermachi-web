import { cookies } from "next/headers";
import { API_BASE, TOKEN_COOKIE } from "@/lib/api";

// Hold-to-talk: forwards the recorded WAV to the backend with the httpOnly
// token (never exposed to the browser) and relays `{ text }` back.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return Response.json({ error: "unauthenticated" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return Response.json({ error: "no_audio" }, { status: 422 });

  const out = new FormData();
  out.append("audio", audio, "voice.wav");
  const hint = form?.get("hint");
  if (typeof hint === "string" && hint.trim()) out.append("hint", hint.slice(0, 1000));
  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/api/ai/transcribe`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      body: out,
      cache: "no-store",
    });
  } catch {
    return Response.json({ error: "upstream_unreachable" }, { status: 502 });
  }
  const body = await upstream.text();
  return new Response(body || "{}", { status: upstream.status, headers: { "Content-Type": "application/json" } });
}
