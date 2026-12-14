import { successResponse, toErrorResponse, withRequestContext } from "@/server/http";
import { resetWorkspace } from "@/server/local-db";
export const runtime = "nodejs";
export async function POST() {
  return withRequestContext(({workspaceId}) => { try { return successResponse(resetWorkspace(workspaceId)); } catch (e) { return toErrorResponse(e); } });
}
