import { NextResponse, type NextRequest } from "next/server";

const LOCALE_PREFIXES = new Set([
  "de", "fr", "es", "it", "pl", "nl", "sv", "nb", "da", "fi", "ja", "pt", "ro", "hr", "el", "sk",
]);

export function middleware(request: NextRequest) {
  const host = (request.headers.get("host") || "").toLowerCase();
  const pathname = request.nextUrl.pathname;
  const firstSeg = pathname.split("/")[1]?.toLowerCase() || "";
  const detectedLocale = LOCALE_PREFIXES.has(firstSeg) ? firstSeg : "en";

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-site-locale", detectedLocale);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("Content-Language", detectedLocale);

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
