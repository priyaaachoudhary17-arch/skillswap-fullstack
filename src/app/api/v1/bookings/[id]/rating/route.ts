import { NextRequest } from "next/server";
import { ratingSchema } from "@/lib/schemas";
import { errorResponse, successResponse, toErrorResponse, withRequestContext } from "@/server/http";
import { rateBooking } from "@/server/local-db";
export const runtime = "nodejs";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;const parsed=ratingSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return errorResponse("INVALID_RATING","Choose a rating from 1 to 5.",422);
  return withRequestContext(async ({workspaceId,activeMemberId})=>{try{return successResponse(await rateBooking(workspaceId,activeMemberId,id,parsed.data.score),201);}catch(e){return toErrorResponse(e);}});
}
