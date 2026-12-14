import { successResponse, withRequestContext } from "@/server/http";
import { getDemoContext } from "@/server/local-db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return withRequestContext(({workspaceId}) => {
    const context = getDemoContext(workspaceId);
    return context ? successResponse(context) : successResponse({workspaceId,activeMemberId:null,members:[]});
  });
}
