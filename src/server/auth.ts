import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Verifies the session. Call it in every protected page and action. */
export const requireUser = cache(async () => {
  if (!isSupabaseConfigured) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  return {
    supabase,
    userId: data.claims.sub,
    email: data.claims.email ?? "",
  };
});
