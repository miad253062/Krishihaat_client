import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

import { auth } from "@/app/lib/auth";


const ROLE_DASHBOARD_MAP: Record<string, string> = {
  admin: "/dashboard/admin",
  operator: "/dashboard/operator",
  user: "/dashboard/user",
};


type ResolvedSession = {
  /**
   * Whether a Better Auth session cookie is present at all. `getSessionCookie`
   * checks both the plain and the `__Secure-` prefixed name that Better Auth
   * uses on HTTPS (production), so a signed-in user is never mistaken for a
   * signed-out one.
   */
  hasSessionCookie: boolean;
  /** The live session from Better Auth, or `null` when it can't be resolved. */
  session: Awaited<ReturnType<typeof auth.api.getSession>>;
};


/**
 * Optimistic check for the proxy: cookie presence decides whether the user may
 * enter the dashboard at all, while the (slower) session lookup only refines
 * the role. If the lookup throws we keep the cookie-based result instead of
 * bouncing a signed-in user back to /login — the dashboard layout still
 * validates the real session client-side.
 */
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

  // Signed-out visitors may only see the auth pages (no cookie -> no loop).
  if (!hasSessionCookie) {
    if (pathname === "/login") return NextResponse.next();
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Signed-in users with a *valid* session skip the auth pages entirely.
  // Only a resolvable session redirects here, so an invalid leftover cookie
  // can't bounce between /login and a dashboard.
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
