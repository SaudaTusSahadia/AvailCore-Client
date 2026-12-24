import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/format";

/**
 * Local-demo entry point for "Continue with Google".
 * The browser performs a full navigation here, just like a real OAuth start
 * route, before landing on the callback page that opens the session.
 */
export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const simulateError = searchParams.get("error");

  if (simulateError) {
    const failure = new URL("/auth/error", request.url);
    failure.searchParams.set("error", simulateError);
    return NextResponse.redirect(failure);
  }

  const callback = new URL("/auth/google/callback", request.url);
  callback.searchParams.set("next", safeNext(searchParams.get("next"), "/dashboard"));
  return NextResponse.redirect(callback);
}
