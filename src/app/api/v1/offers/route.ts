import { NextRequest } from "next/server";
import { offerSchema } from "@/lib/schemas";
import { errorResponse, successResponse, toErrorResponse, withRequestContext } from "@/server/http";
import { createOffer, listOffers } from "@/server/local-db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  return withRequestContext(async ({workspaceId,activeMemberId}) => successResponse(await listOffers(workspaceId,activeMemberId,request.nextUrl.searchParams)));
}
export async function POST(request: NextRequest) {
  const parsed = offerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("INVALID_OFFER", "Check the offer details and add at least one valid future slot.", 422, parsed.error.flatten());
  return withRequestContext(async ({workspaceId,activeMemberId}) => { try { return successResponse(await createOffer(workspaceId,activeMemberId,parsed.data),201); } catch(e) { return toErrorResponse(e); } });
}
