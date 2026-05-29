import "server-only";
import { cookies } from "next/headers";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.fermachi.com";

export const TOKEN_COOKIE = "hf_token";

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

type ApiInit = Omit<RequestInit, "body"> & {
  body?: unknown;
  token?: string | null;
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Pass false to disable Next caching for this call (default: false — server data is dynamic). */
  cache?: RequestCache;
  next?: { revalidate?: number; tags?: string[] };
};

export async function getToken(): Promise<string | null> {
  const c = await cookies();
  return c.get(TOKEN_COOKIE)?.value ?? null;
}

function buildUrl(path: string, query?: ApiInit["query"]): string {
  const url = new URL(path.startsWith("/api") ? path : `/api${path}`, API_BASE);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null) continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

/** Server-side fetch helper. Throws ApiError on non-2xx. */
export async function apiFetch<T = unknown>(
  path: string,
  init: ApiInit = {},
): Promise<T> {
  const { body, token: explicitToken, query, headers, cache, next, ...rest } = init;
  const token = explicitToken === undefined ? await getToken() : explicitToken;

  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers as Record<string, string> | undefined),
  };

  const url = buildUrl(path, query);

  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: cache ?? "no-store",
      next,
    });
  } catch (e) {
    throw new ApiError(0, `Network error contacting ${url}: ${(e as Error).message}`);
  }

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    const msg =
      (parsed && typeof parsed === "object" && "message" in parsed
        ? String((parsed as { message?: unknown }).message ?? "")
        : "") || res.statusText;
    throw new ApiError(res.status, msg || `Request failed (${res.status})`, parsed);
  }

  return parsed as T;
}

/** Build a public (unauth) call without the token header. */
export function apiFetchPublic<T = unknown>(path: string, init: Omit<ApiInit, "token"> = {}) {
  return apiFetch<T>(path, { ...init, token: null });
}
