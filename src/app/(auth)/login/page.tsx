import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;

  return (
    <AuthForm
      mode="login"
      notice={
        error === "auth"
          ? "Sign-in didn't complete. The link may have expired. Try logging in."
          : undefined
      }
    />
  );
}
