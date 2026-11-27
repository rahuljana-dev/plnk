import { NextResponse, type NextRequest } from "next/server";

import { APP_URL, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { takeNextPath } from "@/server/after-login";

/** Landing point for email confirmation links and Google sign-in. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code && isSupabaseConfigured) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${APP_URL}${await takeNextPath()}`);
  }

  return NextResponse.redirect(`${APP_URL}/login?error=auth`);
}
