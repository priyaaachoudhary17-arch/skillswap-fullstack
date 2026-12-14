import { errorResponse, successResponse, toErrorResponse, withRequestContext } from "@/server/http";
import { getOffer } from "@/server/local-db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, {params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return withRequestContext(async ({workspaceId,activeMemberId}) => { try { return successResponse(await getOffer(workspaceId,activeMemberId,id)); } catch(e) { return toErrorResponse(e); } });
}
