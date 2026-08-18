import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect admin routes
  if (pathname.startsWith("/repo/admin")) {
    if (pathname === "/repo/admin/login") {
      return NextResponse.next();
    }
    const adminSession = request.cookies.get("admin-session")?.value || request.headers.get("x-admin-session");
    if (!adminSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/repo/admin/login";
      return NextResponse.redirect(url);
    }
  }

  // Protect agent routes
  if (pathname.startsWith("/repo/agent")) {
    if (pathname === "/repo/agent/login" || pathname === "/repo/agent/register") {
      return NextResponse.next();
    }
    const agentSession = request.cookies.get("agent-session")?.value || request.headers.get("x-agent-session");
    if (!agentSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/repo/agent/login";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/repo/admin/:path*", "/repo/agent/:path*"],
};
