import { NextRequest } from "next/server";
import { bookingSchema } from "@/lib/schemas";
import { errorResponse, successResponse, toErrorResponse, withRequestContext } from "@/server/http";
import { bookSlot, listBookings } from "@/server/local-db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request:NextRequest) {
  return withRequestContext(async ({workspaceId,activeMemberId})=>{
    const view=request.nextUrl.searchParams.get("view")==="mentor"?"mentor":"learner";
    return successResponse({sessions:await listBookings(workspaceId,activeMemberId,view)});
  });
}
export async function POST(request:NextRequest) {
  const parsed=bookingSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return errorResponse("INVALID_BOOKING","Select a valid offer and available time slot.",422,parsed.error.flatten());
  return withRequestContext(async ({workspaceId,activeMemberId})=>{try{return successResponse(await bookSlot(workspaceId,activeMemberId,parsed.data.offerId,parsed.data.slotId,parsed.data.idempotencyKey),201);}catch(e){return toErrorResponse(e);}});
}
