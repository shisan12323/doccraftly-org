import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const host = (request.headers.get("host") || "").toLowerCase();
  const pathname = request.nextUrl.pathname;

  const isWorkersDev = host.endsWith(".workers.dev") || host.includes(".workers.dev:");
  const isPrivateRoute =
    pathname === "/library" ||
    pathname.startsWith("/library/") ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/");

  if (isWorkersDev || isPrivateRoute) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|og/).*)",
  ],
};
