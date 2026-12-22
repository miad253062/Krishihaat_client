import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

import { auth } from "@/app/lib/auth";


const ROLE_DASHBOARD_MAP: Record<string, string> = {
  admin: "/dashboard/admin",
  operator: "/dashboard/operator",
  user: "/dashboard/user",
};


type ResolvedSession = {
  hasSessionCookie: boolean;
  session: Awaited<ReturnType<typeof auth.api.getSession>>;
};


async function resolveSession(request: NextRequest): Promise<ResolvedSession> {
  const hasSessionCookie = getSessionCookie(request.headers) !== null;
  if (!hasSessionCookie) {
    return { hasSessionCookie: false, session: null };
  }

  try {
    const session = await auth.api.getSession({ headers: request.headers });
    return { hasSessionCookie: true, session };
  } catch (error) {
    console.error("proxy: failed to resolve session:", error);
    return { hasSessionCookie: true, session: null };
  }
}


export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { hasSessionCookie, session } = await resolveSession(request);

  const rawRole = session?.user?.role?.trim().toLowerCase() || "user";
  const userDashboard = ROLE_DASHBOARD_MAP[rawRole] ?? ROLE_DASHBOARD_MAP.user;

  if (!hasSessionCookie) {
    if (pathname === "/login") return NextResponse.next();
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname === "/login") {
    if (session) return NextResponse.redirect(new URL(userDashboard, request.url));
    return NextResponse.next();
  }

  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return NextResponse.redirect(new URL(userDashboard, request.url));
  }

  for (const [roleKey, rolePath] of Object.entries(ROLE_DASHBOARD_MAP)) {
    const isAccessingRolePath =
      pathname === rolePath || pathname.startsWith(`${rolePath}/`);

    if (isAccessingRolePath && rawRole !== roleKey) {
      return NextResponse.redirect(new URL(userDashboard, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
