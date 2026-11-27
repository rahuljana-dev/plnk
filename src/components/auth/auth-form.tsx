"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FormField } from "@/components/form-field";
import { GoogleButton } from "@/components/auth/google-button";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/form";
import { signIn, signUp } from "@/server/actions/auth";

export function AuthForm({
  mode,
  notice,
}: {
  mode: "login" | "signup";
  notice?: string;
}) {
  const isSignUp = mode === "signup";
  const [state, action, pending] = useActionState<FormState, FormData>(
    isSignUp ? signUp : signIn,
    { error: notice },
  );

  return (
    <div className="grid gap-6">
      <div className="grid gap-2 text-center">
        <h1 className="text-[28px] font-medium">
          {isSignUp ? "Create your account" : "Log in to Inbit"}
        </h1>
        <p className="text-muted-foreground">
          {isSignUp ? "Already have an account? " : "Don't have an account? "}
          <Link
            href={isSignUp ? "/login" : "/signup"}
            className="font-medium text-foreground underline underline-offset-4"
          >
            {isSignUp ? "Log in" : "Sign up"}
          </Link>
        </p>
      </div>

      <FormMessage state={state} />

      <GoogleButton />

      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      <form action={action} className="grid gap-4" noValidate>
        {isSignUp && (
          <FormField
            label="Name"
            name="full_name"
            autoComplete="name"
            defaultValue={state.values?.full_name}
            errors={state.fieldErrors?.full_name}
          />
        )}
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          errors={state.fieldErrors?.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          errors={state.fieldErrors?.password}
          hint={isSignUp ? "At least 8 characters" : undefined}
        />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Please wait…" : isSignUp ? "Sign up" : "Log in"}
        </Button>
      </form>
    </div>
  );
}
