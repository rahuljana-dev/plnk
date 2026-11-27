import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  isSupabaseConfigured,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from "@/lib/env";
import { NEXT_COOKIE, safeNextPath } from "@/lib/next-path";

/** Refreshes the auth session and keeps signed-out users out of the app. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = pathname.startsWith("/dashboard");
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured) {
    return isProtected
      ? NextResponse.redirect(new URL("/login", request.url))
      : response;
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims);

  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    return redirect;
  };

  if (isProtected && !isSignedIn) return redirectTo("/login");
  if (pathname.startsWith("/invite/") && !isSignedIn) {
    const login = redirectTo("/login");
    // Brings them back to the invitation once they have signed in.
    login.cookies.set(NEXT_COOKIE, safeNextPath(pathname), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60,
      path: "/",
    });
    return login;
  }
  if ((pathname === "/login" || pathname === "/signup") && isSignedIn) {
    return redirectTo("/dashboard");
  }

  return response;
}

// Short links are deliberately excluded so redirects stay fast.
export const config = {
  matcher: ["/dashboard/:path*", "/invite/:path*", "/login", "/signup"],
};
