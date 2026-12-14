import { successResponse, withRequestContext } from "@/server/http";
import { getWallet } from "@/server/local-db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() { return withRequestContext(async ({workspaceId,activeMemberId})=>successResponse(await getWallet(workspaceId,activeMemberId))); }
