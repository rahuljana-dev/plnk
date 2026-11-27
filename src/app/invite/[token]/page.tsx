import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { ROLE_NAMES } from "@/lib/roles";
import { signOut } from "@/server/actions/auth";
import { requireUser } from "@/server/auth";

import { AcceptButton } from "./accept-button";

export const metadata: Metadata = {
  title: "Invitation",
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const { supabase, email } = await requireUser();
  const { data } = await supabase.rpc("get_invite", { p_token: token });
  const invite = data?.[0];

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-md content-center gap-6 px-4 py-12 text-center">
      <Logo href="/dashboard" className="justify-self-center" />
      <div className="grid gap-4 rounded-xl border bg-card p-6">
        {invite ? (
          <>
            <h1 className="text-xl font-medium break-words">Join {invite.workspace_name}</h1>
            <p>
              You are invited as <strong>{ROLE_NAMES[invite.role]}</strong>.
            </p>
            <AcceptButton token={token} />
          </>
        ) : (
          <>
            <h1 className="text-xl font-medium">Invitation not available</h1>
            <p>
              It may have expired or been used, or it was sent to a different address.
              You are signed in as <strong className="break-all">{email}</strong>.
            </p>
            <form action={signOut}>
              <Button type="submit" variant="outline" className="w-full">
                Sign out and use another account
              </Button>
            </form>
          </>
        )}
        <Link href="/dashboard" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
