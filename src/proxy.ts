import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/app/lib/auth";


const ROLE_DASHBOARD_MAP: Record<string, string> = {
  admin: "/dashboard/admin",
  operator: "/dashboard/operator",
  user: "/dashboard/user",
};


export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let session: Awaited<ReturnType<typeof auth.api.getSession>>;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {

    session = null;
  }

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const rawRole = session.user.role?.trim().toLowerCase() || "user";
  const userDashboard = ROLE_DASHBOARD_MAP[rawRole] ?? ROLE_DASHBOARD_MAP.user;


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
  matcher: ["/dashboard/:path*"],
};