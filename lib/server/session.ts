import "server-only";
import type { NextRequest, NextResponse } from "next/server";

/**
 * Server-only session helpers. The admin's access and refresh tokens live exclusively in
 * HttpOnly cookies on this site's own origin; browser JavaScript never sees them.
 */

export const ACCESS_COOKIE = "tca_at";
export const REFRESH_COOKIE = "tca_rt";
/** Non-secret marker that tells the page guard a session exists. Holds no token. */
export const SESSION_HINT_COOKIE = "tca_session";
/** Header the browser client adds to every state-changing request (cross-site forms can't). */
export const CLIENT_HEADER = "x-tc-client";
export const CLIENT_VALUE = "admin-console";

const ACCESS_MAX_AGE = 15 * 60;
/** Admin sign-ins are capped at 7 days even though the API allows longer sessions. */
const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

export type BackendConfig = { ok: true; url: string } | { ok: false; problem: string };

/** Reads THECLUTTER_API_URL, tolerating copy-paste artefacts and explaining real mistakes. */
export function backendConfig(): BackendConfig {
  const raw = process.env.THECLUTTER_API_URL;
  if (!raw || !raw.trim()) return { ok: false, problem: "THECLUTTER_API_URL is not set" };
  const value = raw
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .trim()
    .replace(/\/+$/, "");
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, problem: "THECLUTTER_API_URL is not a valid URL" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, problem: "THECLUTTER_API_URL must start with https://" };
  if (!url.pathname.endsWith("/api/v1")) return { ok: false, problem: "THECLUTTER_API_URL must end with /api/v1" };
  return { ok: true, url: value };
}

function secureCookies() {
  const setting = process.env.SESSION_COOKIE_SECURE;
  if (setting === "false") return false;
  if (setting === "true") return true;
  return process.env.NODE_ENV === "production";
}

export type TokenPair = { accessToken: string; refreshToken: string; sessionExpiresAt?: string };

function sessionSeconds(tokens: TokenPair) {
  if (!tokens.sessionExpiresAt) return SESSION_MAX_AGE;
  const seconds = Math.floor((new Date(tokens.sessionExpiresAt).getTime() - Date.now()) / 1000);
  return Number.isFinite(seconds) ? Math.max(0, Math.min(SESSION_MAX_AGE, seconds)) : SESSION_MAX_AGE;
}

export function setSessionCookies(response: NextResponse, tokens: TokenPair) {
  const base = { httpOnly: true, secure: secureCookies(), sameSite: "strict" as const, path: "/" };
  const maxAge = sessionSeconds(tokens);
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...base, maxAge: ACCESS_MAX_AGE });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...base, maxAge, path: "/api/session" });
  response.cookies.set(SESSION_HINT_COOKIE, "1", { ...base, maxAge });
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { path: "/api/session", maxAge: 0 });
  response.cookies.set(SESSION_HINT_COOKIE, "", { path: "/", maxAge: 0 });
}

export type BackendError = { code: string; message: string; details?: unknown; retryAfter?: number };
export type BackendEnvelope = {
  success: boolean;
  data: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- shape depends on the endpoint
  meta?: unknown;
  error: BackendError | null;
};
export type BackendResult = { status: number; body: BackendEnvelope };

export function errorBody(code: string, message: string): BackendEnvelope {
  return { success: false, data: null, error: { code, message } };
}

export function retryAfterSeconds(response: Response) {
  for (const header of ["retry-after", "ratelimit-reset"]) {
    const seconds = Number(response.headers.get(header));
    if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);
  }
  return undefined;
}

/** Calls the API. Failures that never reach it are logged with their real cause. */
export async function callBackend(
  pathAndQuery: string,
  init: RequestInit & { timeoutMs?: number },
): Promise<{ ok: true; response: Response } | { ok: false; result: BackendResult }> {
  const config = backendConfig();
  if (!config.ok) {
    console.error(`[theclutter-admin] ${config.problem}`);
    return {
      ok: false,
      result: { status: 500, body: errorBody("CONSOLE_MISCONFIGURED", "The console can't reach the theclutter API because of a setup problem. Check THECLUTTER_API_URL.") },
    };
  }
  const target = `${config.url}${pathAndQuery}`;
  try {
    const response = await fetch(target, {
      ...init,
      headers: { ...(init.headers as Record<string, string>), "X-Client": "admin" },
      cache: "no-store",
      signal: AbortSignal.timeout(init.timeoutMs ?? 20_000),
    });
    return { ok: true, response };
  } catch (error) {
    const err = error as Error & { cause?: { code?: string; message?: string } };
    const timedOut = err.name === "TimeoutError" || err.name === "AbortError";
    const url = new URL(target);
    console.error(`[theclutter-admin] ${init.method ?? "GET"} ${url.host}${url.pathname} failed: ${err.name}: ${err.message}${err.cause ? ` (cause: ${err.cause.code ?? ""} ${err.cause.message ?? ""})` : ""}`);
    return {
      ok: false,
      result: {
        status: timedOut ? 504 : 502,
        body: errorBody(
          "BACKEND_UNAVAILABLE",
          timedOut ? "The theclutter API is taking too long to answer. Please try again." : "The theclutter API can't be reached right now. Please try again in a moment.",
        ),
      },
    };
  }
}

export function unexpectedResponse(status: number): BackendResult {
  console.error(`[theclutter-admin] API answered HTTP ${status} without a JSON body`);
  return { status: 502, body: errorBody("BACKEND_BAD_RESPONSE", "The theclutter API gave an unexpected answer. Please try again.") };
}

/** JSON request to the API from this server. */
export async function backendJson(path: string, init: { method: string; token?: string; body?: unknown }): Promise<BackendResult> {
  const call = await callBackend(path, {
    method: init.method,
    headers: {
      Accept: "application/json",
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (!call.ok) return call.result;
  const body = (await call.response.json().catch(() => null)) as BackendEnvelope | null;
  if (!body || typeof body.success !== "boolean") return unexpectedResponse(call.response.status);
  if (call.response.status === 429 && body.error) body.error.retryAfter = retryAfterSeconds(call.response);
  return { status: call.response.status, body };
}

/**
 * Rejects state-changing requests that don't come from this site's own pages. Cookies are
 * already SameSite=Strict; this adds an Origin check and a custom header.
 */
export function isTrustedMutation(request: NextRequest) {
  if (request.headers.get(CLIENT_HEADER) !== CLIENT_VALUE) return false;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const forbidden = () => errorBody("FORBIDDEN", "This action was blocked for your security. Please refresh the page and try again.");
