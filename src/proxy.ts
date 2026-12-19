import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/app/lib/auth";

/**
 * Server-side guard for the dashboard.
 *
 * Note: in Next.js 16 the `middleware.ts` convention is deprecated and renamed
 * to `proxy.ts` — the functionality is the same.
 *
 * - Signed out            -> `/dashboard/*` redirects to `/login`
 * - Signed in, not an admin -> `/dashboard/admin/*` redirects to `/dashboard`
 *
 * The session is resolved from the BetterAuth cookie through the same `auth`
 * instance the app uses, so login/logout flows are unaffected.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let session: Awaited<ReturnType<typeof auth.api.getSession>>;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    // Missing env vars or a DB hiccup must never expose the dashboard.
    session = null;
  }

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const role = session.user.role?.trim() || "user";

  if (pathname.startsWith("/dashboard/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
