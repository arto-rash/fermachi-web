import "server-only";
import { cookies, headers } from "next/headers";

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
  /** Pass false to disable Next caching for this call (default: false – server data is dynamic). */
  cache?: RequestCache;
  next?: { revalidate?: number; tags?: string[] };
};

export async function getToken(): Promise<string | null> {
  const c = await cookies();
  return c.get(TOKEN_COOKIE)?.value ?? null;
}

/** App language for the X-Locale header, so the API localizes its messages. */
async function getLocaleHeader(): Promise<string> {
  const c = await cookies();
  const v = c.get("hf_locale")?.value;
  return v === "en" || v === "ru" ? v : "az";
}

/**
 * Anonymous analytics id set by VisitTracker (plain cookie, not identity).
 * Forwarded so server-recorded events (listing views) tie to the same visitor.
 */
async function getVisitorHeader(): Promise<Record<string, string>> {
  const c = await cookies();
  const v = c.get("fv_id")?.value;
  return v ? { "X-Visitor-Id": v.slice(0, 64) } : {};
}

/**
 * Forward the visitor's real browser UA (API calls otherwise carry Node's),
 * so the API's bot filter judges the actual client, e.g. for listing views.
 * Outside a request context (build-time fetches) there is none to forward.
 */
async function getUaHeader(): Promise<Record<string, string>> {
  try {
    const ua = (await headers()).get("user-agent");
    return ua ? { "User-Agent": ua } : {};
  } catch {
    return {};
  }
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
    "X-Locale": await getLocaleHeader(),
    "X-Platform": "web",
    ...(await getVisitorHeader()),
    ...(await getUaHeader()),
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
      // Default to no-store, but if a caller opts into time-based revalidation
      // (next.revalidate) leave cache unset so Next can actually cache it –
      // "no-store" + revalidate conflict and Next would ignore the revalidate.
      cache: cache ?? (next?.revalidate != null ? undefined : "no-store"),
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

/**
 * Multipart upload helper. `apiFetch` JSON-stringifies its body, so it can't send
 * a `FormData`/file. This variant posts the FormData as-is and lets the runtime set
 * the `multipart/form-data` boundary itself (we must NOT set Content-Type manually).
 * Auth uses the same bearer token as the JSON calls.
 */
export async function apiUpload<T = unknown>(
  path: string,
  form: FormData,
  init: { method?: string; token?: string | null } = {},
): Promise<T> {
  const token = init.token === undefined ? await getToken() : init.token;
  const url = buildUrl(path);

  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let res: Response;
  try {
    res = await fetch(url, {
      method: init.method ?? "POST",
      headers: finalHeaders,
      body: form,
      cache: "no-store",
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
    throw new ApiError(res.status, msg || `Upload failed (${res.status})`, parsed);
  }

  return parsed as T;
}
