import { NextResponse, type NextRequest } from "next/server";

// Local-only demo: there is no external identity provider or sign-in page.
// The API issues an opaque, HttpOnly demo-session cookie during /demo/bootstrap.
export function proxy(_request: NextRequest) {
  return NextResponse.next();
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|gif)$).*)"],
};
