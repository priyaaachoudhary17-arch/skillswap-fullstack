import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { DomainError, getWorkspaceByToken, pool } from "@/server/local-db";

export const DEMO_COOKIE = "skillswap_demo_session";

export async function getRequestContext() {
  const jar = await cookies();
  const token = jar.get(DEMO_COOKIE)?.value;
  const workspaceId = await getWorkspaceByToken(token);
  if (!workspaceId) return { response: errorResponse("DEMO_SESSION_MISSING", "Your local demo session is missing or expired. Refresh the home page to start a new local session.", 401) } as const;
  const mod = await import("@/server/local-db");
  const workspace = await mod.db.row(mod.pool, "SELECT active_member_id FROM workspaces WHERE id=$1", [workspaceId]) as {active_member_id:string}|undefined;
  if (!workspace) return { response: errorResponse("WORKSPACE_NOT_FOUND", "Your local demo workspace could not be loaded. Reset the demo to start again.", 404) } as const;
  return { workspaceId, activeMemberId: workspace.active_member_id } as const;
}

export function errorResponse(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: { code, message, details, requestId: crypto.randomUUID() } }, { status, headers: { "Cache-Control": "private, no-store, max-age=0" } });
}
export function successResponse(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status, headers: { "Cache-Control": "private, no-store, max-age=0" } });
}
export function toErrorResponse(error: unknown) {
  if (error instanceof DomainError) return errorResponse(error.code, error.message, error.status, error.details);
  console.error("Local SkillSwap API error", error);
  return errorResponse("INTERNAL_ERROR", "The local server could not complete this action. Check the terminal for details and try again.", 500);
}
export type RequestContext = { workspaceId: string; activeMemberId: string };
export async function withRequestContext(handler: (ctx: RequestContext) => Promise<Response> | Response) {
  try {
    const ctx = await getRequestContext();
    if ("response" in ctx) return ctx.response;
    return await handler(ctx);
  } catch (error) { return toErrorResponse(error); }
}
