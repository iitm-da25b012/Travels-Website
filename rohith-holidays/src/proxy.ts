import { updateSession } from "@/lib/supabase/middleware";
import { NextRequest, NextResponse } from "next/server";

function copyCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const { supabaseResponse, user, error } = await updateSession(request);

    if (pathname === "/admin/login") {
      return supabaseResponse;
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const userEmail = user?.email?.trim().toLowerCase();
    const emailMatches = Boolean(adminEmail && userEmail && userEmail === adminEmail);

    // Fail closed when ADMIN_EMAIL is missing; otherwise any signed-in
    // Supabase account would be able to enter the admin area.
    if (!adminEmail || error || !user || !emailMatches) {
      console.log("PROXY AUTH DEBUG:", {
        pathname,
        hasAdminEmail: Boolean(adminEmail),
        hasUser: Boolean(user),
        emailMatches,
        error: error?.message,
        cookieNames: request.cookies.getAll().map((c) => c.name),
      });

      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("redirect", pathname);
      if (user || !adminEmail) url.searchParams.set("error", "unauthorized");

      const redirectResponse = NextResponse.redirect(url);
      copyCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }

    return supabaseResponse;
  }

  const { supabaseResponse } = await updateSession(request);
  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*"],
};
