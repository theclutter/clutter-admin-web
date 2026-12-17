import { NextResponse, type NextRequest } from "next/server";
import { backendJson, clearSessionCookies, errorBody, forbidden, isTrustedMutation, setSessionCookies } from "@/lib/server/session";

/** Signs an admin in. Non-admin accounts are refused and their new session is ended at once. */
export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json(forbidden(), { status: 403 });
  const input = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  if (typeof input?.email !== "string" || typeof input?.password !== "string" || !input.email || !input.password) {
    return NextResponse.json(errorBody("VALIDATION_ERROR", "Enter your email and password"), { status: 400 });
  }

  const login = await backendJson("/auth/login", { method: "POST", body: { email: input.email.trim().toLowerCase(), password: input.password } });
  if (login.status !== 200 || !login.body.success) return NextResponse.json(login.body, { status: login.status });

  const { accessToken, refreshToken, sessionExpiresAt, user } = login.body.data;
  if (user.role !== "admin") {
    await backendJson("/auth/logout", { method: "POST", token: accessToken, body: {} });
    const denied = NextResponse.json(errorBody("NOT_ADMIN", "This console is for theclutter staff. Use the app or theclutter.ng to buy and sell."), { status: 403 });
    clearSessionCookies(denied);
    return denied;
  }

  const response = NextResponse.json({ success: true, data: { user }, error: null });
  setSessionCookies(response, { accessToken, refreshToken, sessionExpiresAt });
  return response;
}
