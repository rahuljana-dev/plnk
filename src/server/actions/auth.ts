"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  APP_URL,
  isSupabaseConfigured,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from "@/lib/env";
import { invalid, readForm, type FormState } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import { profileSchema, signInSchema, signUpSchema } from "@/lib/validations";
import { takeNextPath } from "@/server/after-login";
import { requireUser } from "@/server/auth";

const NOT_CONFIGURED = "Supabase is not configured yet. See the README.";

export async function signIn(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const raw = readForm(formData, ["email", "password"]);
  const values = { email: raw.email };
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, values);
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: error.message, values };

  redirect(await takeNextPath());
}

export async function signUp(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const raw = readForm(formData, ["full_name", "email", "password"]);
  const values = { full_name: raw.full_name, email: raw.email };
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, values);
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED, values };

  const { email, password, full_name } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name },
      emailRedirectTo: `${APP_URL}/auth/callback`,
    },
  });
  if (error) return { error: error.message, values };

  // No session means the project requires email confirmation.
  if (!data.session) {
    return { message: "Check your email to confirm your account." };
  }

  redirect(await takeNextPath());
}

export async function signInWithGoogle(): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

  // Without this check a disabled provider shows the user a raw JSON error.
  if (!(await isProviderEnabled("google"))) {
    return { error: "Google sign-in isn't set up yet. See the README." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${APP_URL}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    return { error: "Could not start Google sign-in. Please try again." };
  }

  redirect(data.url);
}

async function isProviderEnabled(provider: string) {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const settings = await response.json();
    return Boolean(settings.external?.[provider]);
  } catch {
    return false;
  }
}

export async function signOut() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateProfile(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  const values = readForm(formData, ["full_name"]);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { error } = await supabase
    .from("profiles")
    .update(parsed.data)
    .eq("id", userId);
  if (error) return { error: "Could not save your profile.", values };

  revalidatePath("/dashboard", "layout"); // the header shows the name
  return { message: "Profile saved.", values };
}
