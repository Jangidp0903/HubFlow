import { NextResponse, type NextRequest } from "next/server";
import { verifyAccessToken, verifyRefreshToken } from "@/lib/security/tokens";

const ACCESS_COOKIE_NAME = "hf_access_token";
const REFRESH_COOKIE_NAME = "hf_refresh_token";

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  const accessPayload = accessToken
    ? await verifyAccessToken(accessToken)
    : null;
  const hasValidAccess = Boolean(accessPayload);
  const hasValidRefresh =
    !hasValidAccess && refreshToken
      ? Boolean(await verifyRefreshToken(refreshToken))
      : false;

  const isAuthenticated = hasValidAccess || hasValidRefresh;

  const PROTECTED_PREFIXES = [
    "/vehicles",
    "/daily-operations",
    "/eod-report",
    "/hubs",
    "/admin",
    "/users",
    "/salary-slip",
    "/settings",
  ];

  const isHubsRoute = pathname === "/hubs" || pathname.startsWith("/hubs/");

  const isAdminRoute =
    pathname === "/admin" || pathname.startsWith("/admin/");

  const isUsersRoute =
    pathname === "/users" || pathname.startsWith("/users/");

  const isProtectedRoute =
    pathname === "/" ||
    PROTECTED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

  if (pathname === "/login" && isAuthenticated) {
    return applySecurityHeaders(
      NextResponse.redirect(new URL("/", request.url))
    );
  }

  if (isProtectedRoute && !isAuthenticated) {
    return applySecurityHeaders(
      NextResponse.redirect(new URL("/login", request.url))
    );
  }

  if (
    (isHubsRoute || isUsersRoute) &&
    accessPayload &&
    accessPayload.role !== "super_admin" &&
    accessPayload.role !== "admin"
  ) {
    return applySecurityHeaders(
      NextResponse.redirect(new URL("/", request.url))
    );
  }

  if (isAdminRoute && accessPayload && accessPayload.role !== "super_admin") {
    return applySecurityHeaders(
      NextResponse.redirect(new URL("/", request.url))
    );
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|offline\\.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
