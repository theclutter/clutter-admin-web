import { NextResponse } from "next/server";
import { backendConfig, callBackend } from "@/lib/server/session";

/** Liveness for the console and its link to the API. */
export async function GET() {
  const config = backendConfig();
  if (!config.ok) return NextResponse.json({ ok: false, api: config.problem }, { status: 500 });
  const call = await callBackend("/meta", { method: "GET", timeoutMs: 5_000 });
  const apiOk = call.ok && call.response.ok;
  return NextResponse.json({ ok: apiOk, api: apiOk ? "reachable" : "unreachable" }, { status: apiOk ? 200 : 503 });
}
