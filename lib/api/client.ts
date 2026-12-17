/**
 * Browser API client. Every call goes to this site's own `/api/tc/*` proxy, which attaches the
 * session from HttpOnly cookies. Responses use the API envelope `{ success, data, meta?, error }`.
 */

export type ListMeta = { page: number; limit: number; total: number; totalPages: number };
export type ListResult<T> = { items: T[]; meta: ListMeta };

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
    public retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type Query = Record<string, string | number | boolean | undefined | null>;
type Method = "GET" | "POST" | "PATCH" | "DELETE";

const CLIENT_HEADER = { "X-TC-Client": "admin-console" } as const;
const OFFLINE = "You're not connected to the internet. Please check your connection and try again.";

export function buildQuery(query?: Query) {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshOnce(): Promise<boolean> {
  const run = async () => (await fetch("/api/session/refresh", { method: "POST", headers: CLIENT_HEADER, credentials: "same-origin" })).ok;
  // Serialise across tabs: two refreshes with the same token would revoke the session.
  if (typeof navigator !== "undefined" && navigator.locks) return navigator.locks.request("theclutter-admin-refresh", run);
  return run();
}

export function refreshSession() {
  refreshInFlight ??= refreshOnce().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

function redirectTo(path: string) {
  if (typeof window !== "undefined" && window.location.pathname !== path.split("?")[0]) window.location.assign(path);
}

async function send(path: string, method: Method, query: Query | undefined, body: unknown, retried: boolean): Promise<{ data: unknown; meta?: ListMeta }> {
  let response: Response;
  try {
    response = await fetch(`/api/tc${path}${buildQuery(query)}`, {
      method,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...(method !== "GET" ? CLIENT_HEADER : {}), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", OFFLINE);
  }
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: unknown;
    meta?: ListMeta;
    error?: { code: string; message: string; details?: unknown } | null;
  } | null;
  if (response.ok && payload?.success) return { data: payload.data, meta: payload.meta };

  const code = payload?.error?.code ?? "UNKNOWN_ERROR";
  const message = payload?.error?.message ?? "Something went wrong. Please try again.";
  if (response.status === 401 && !retried && (code === "UNAUTHENTICATED" || code === "INVALID_TOKEN" || code === "TOKEN_EXPIRED")) {
    if (await refreshSession()) return send(path, method, query, body, true);
    redirectTo("/login?reason=expired");
  } else if (response.status === 401) {
    redirectTo("/login?reason=expired");
  } else if (code === "ACCOUNT_BANNED" || (response.status === 403 && code === "FORBIDDEN" && path.startsWith("/admin"))) {
    await fetch("/api/session/logout", { method: "POST", headers: CLIENT_HEADER }).catch(() => undefined);
    redirectTo("/login?reason=forbidden");
  }
  throw new ApiError(response.status, code, message, payload?.error?.details, Number(response.headers.get("retry-after")) || undefined);
}

export const apiGet = async <T>(path: string, query?: Query) => (await send(path, "GET", query, undefined, false)).data as T;

export async function apiList<T>(path: string, query?: Query): Promise<ListResult<T>> {
  const result = await send(path, "GET", query, undefined, false);
  const items = (result.data ?? []) as T[];
  return { items, meta: result.meta ?? { page: 1, limit: items.length, total: items.length, totalPages: 1 } };
}

export const apiSend = async <T>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown) => (await send(path, method, undefined, body, false)).data as T;

export async function sessionRequest<T>(path: "/api/session/login" | "/api/session/logout", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { method: "POST", credentials: "same-origin", headers: { ...CLIENT_HEADER, "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", OFFLINE);
  }
  const payload = (await response.json().catch(() => null)) as { success?: boolean; data?: T; error?: { code: string; message: string; retryAfter?: number } } | null;
  if (response.ok && payload?.success) return payload.data as T;
  throw new ApiError(
    response.status,
    payload?.error?.code ?? "UNKNOWN_ERROR",
    payload?.error?.message ?? "Something went wrong. Please try again.",
    undefined,
    payload?.error?.retryAfter ?? (Number(response.headers.get("retry-after")) || undefined),
  );
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (error instanceof ApiError) return error.message;
  return fallback;
}
