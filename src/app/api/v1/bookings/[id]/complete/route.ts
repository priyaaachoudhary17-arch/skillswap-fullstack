import { NextRequest } from "next/server";
import { mutationSchema } from "@/lib/schemas";
import { errorResponse, successResponse, toErrorResponse, withRequestContext } from "@/server/http";
import { completeBooking } from "@/server/local-db";
export const runtime = "nodejs";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;const parsed=mutationSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return errorResponse("INVALID_REQUEST","A valid completion request is required.",422);
  return withRequestContext(async ({workspaceId,activeMemberId})=>{try{return successResponse(await completeBooking(workspaceId,activeMemberId,id,parsed.data.idempotencyKey));}catch(e){return toErrorResponse(e);}});
}
