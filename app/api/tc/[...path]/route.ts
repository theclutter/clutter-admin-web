import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, callBackend, errorBody, forbidden, isTrustedMutation, retryAfterSeconds, unexpectedResponse } from "@/lib/server/session";

/**
 * Forwards console requests to the theclutter API with the session's access token. It adds no
 * business logic: the API validates and authorises every call (requireAdmin). Only the routes the
 * console uses are reachable; anything else (for example /internal/jobs) is refused here.
 */
const ID = "[a-f\\d]{24}";
const rule = (methods: string[], pattern: string) => ({ methods, pattern: new RegExp(`^${pattern}$`, "i") });
const ALLOWED = [
  rule(["GET"], "me"),
  rule(["GET"], "meta"),
  rule(["GET"], "admin/dashboard(/activity)?"),
  rule(["GET"], "admin/users"),
  rule(["GET"], `admin/users/${ID}`),
  rule(["PATCH"], `admin/users/${ID}/(status|role)`),
  rule(["POST"], `admin/users/${ID}/sign-out`),
  rule(["GET"], "admin/listings"),
  rule(["GET"], `admin/listings/${ID}`),
  rule(["POST"], `admin/listings/${ID}/(hide|remove|restore)`),
  rule(["GET"], "admin/reports(/summary)?"),
  rule(["GET"], `admin/reports/${ID}`),
  rule(["POST"], `admin/reports/${ID}/resolve`),
  rule(["GET", "POST"], "admin/catalog/(categories|areas)"),
  rule(["PATCH", "DELETE"], `admin/catalog/(categories|areas)/${ID}`),
  rule(["GET"], "admin/(audit|system)"),
  rule(["POST"], "admin/jobs/(freshness-sweep|cleanup)/run"),
  rule(["POST"], "admin/broadcast"),
  rule(["GET"], "notifications(/unread-count)?"),
  rule(["POST"], "notifications/read-all"),
];

const MAX_BODY_BYTES = 256 * 1024;

type Context = { params: Promise<{ path: string[] }> };

async function forward(request: NextRequest, context: Context) {
  const path = (await context.params).path.join("/");
  const method = request.method;
  if (!ALLOWED.some((entry) => entry.methods.includes(method) && entry.pattern.test(path))) {
    return NextResponse.json(errorBody("NOT_FOUND", "This page or action is not available."), { status: 404 });
  }
  if (method !== "GET" && !isTrustedMutation(request)) return NextResponse.json(forbidden(), { status: 403 });
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) return NextResponse.json(errorBody("UNAUTHENTICATED", "Please sign in."), { status: 401 });

  const headers: Record<string, string> = { Accept: "application/json", Authorization: `Bearer ${token}` };
  let body: ArrayBuffer | undefined;
  if (method !== "GET") {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return NextResponse.json(errorBody("PAYLOAD_TOO_LARGE", "Request body is too large"), { status: 413 });
    body = await request.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) return NextResponse.json(errorBody("PAYLOAD_TOO_LARGE", "Request body is too large"), { status: 413 });
    const contentType = request.headers.get("content-type");
    if (contentType) headers["Content-Type"] = contentType;
  }

  const call = await callBackend(`/${path}${request.nextUrl.search}`, { method, headers, body: body && body.byteLength ? body : undefined, timeoutMs: 60_000 });
  if (!call.ok) return NextResponse.json(call.result.body, { status: call.result.status });
  const upstream = call.response;
  const type = upstream.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) {
    const failure = unexpectedResponse(upstream.status);
    return NextResponse.json(failure.body, { status: failure.status });
  }
  const retryAfter = upstream.status === 429 ? retryAfterSeconds(upstream) : undefined;
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": type, "Cache-Control": "no-store", ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) },
  });
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
