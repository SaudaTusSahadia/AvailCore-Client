import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "availcore_session";

/** Signed-out-only screens. A visitor with a session is sent to the dashboard. */
const AUTH_PAGES = new Set([
  "/login",
  "/register",
  "/verify-email",
  "/verify-totp",
  "/forgot-password",
  "/verify-reset-otp",
  "/reset-password",
]);

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isAuthPage = AUTH_PAGES.has(pathname);

  if (isDashboard && !hasSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    // Store only a relative, single-slash destination. The login page validates it again.
    const destination = pathname + search;
    loginUrl.searchParams.set("next", destination.startsWith("/") && !destination.startsWith("//") ? destination : "/dashboard");
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && hasSession) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/register",
    "/verify-email",
    "/verify-totp",
    "/forgot-password",
    "/verify-reset-otp",
    "/reset-password",
  ],
};
