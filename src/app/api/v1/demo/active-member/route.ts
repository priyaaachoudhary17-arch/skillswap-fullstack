import { NextRequest } from "next/server";
import { activeMemberSchema } from "@/lib/schemas";
import { errorResponse, successResponse, toErrorResponse, withRequestContext } from "@/server/http";
import { setActiveMember } from "@/server/local-db";
export const runtime = "nodejs";
export async function PATCH(request: NextRequest) {
  const parsed = activeMemberSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("INVALID_MEMBER", "Select a valid demo member.", 422, parsed.error.flatten());
  return withRequestContext(async ({workspaceId}) => { try { return successResponse(await setActiveMember(workspaceId, parsed.data.memberId)); } catch (e) { return toErrorResponse(e); } });
}
