import { successResponse, toErrorResponse, withRequestContext } from "@/server/http";
import { getBooking } from "@/server/local-db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return withRequestContext(({workspaceId,activeMemberId})=>{try{return successResponse(getBooking(workspaceId,activeMemberId,id));}catch(e){return toErrorResponse(e);}});
}
