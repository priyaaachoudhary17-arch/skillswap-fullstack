import { cookies } from "next/headers";
import { ensureDemoSession } from "@/server/local-db";
import { DEMO_COOKIE, errorResponse, successResponse } from "@/server/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST() {
  try {
    const jar = await cookies();
    const existing = jar.get(DEMO_COOKIE)?.value;
    const result = await ensureDemoSession(existing);
    const response = successResponse(result.context);
    if (!existing || existing !== result.token) response.cookies.set(DEMO_COOKIE, result.token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60,
    });
    return response;
  } catch (error) {
    console.error("Local demo bootstrap failed", error);
    return errorResponse("LOCAL_BOOTSTRAP_FAILED", "Could not initialize the local demo database. Check that the project folder is writable and restart the server.", 500);
  }
}
