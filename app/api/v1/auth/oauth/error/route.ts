import { NextResponse, type NextRequest } from "next/server";

/** OAuth providers redirect here when something goes wrong; forward to the friendly error page. */
export function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("error") || "oauth_failed";
  const failure = new URL("/auth/error", request.url);
  failure.searchParams.set("error", code);
  return NextResponse.redirect(failure);
}
