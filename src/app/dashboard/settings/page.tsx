import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ProfileForm } from "@/components/profile-form";
import { Button } from "@/components/ui/button";
import { signOut } from "@/server/actions/auth";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase, userId, email } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .maybeSingle();

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <PageHeader title="Settings" />
      <ProfileForm fullName={profile?.full_name ?? ""} email={email} />
      <form action={signOut}>
        <Button type="submit" variant="outline">
          Sign out
        </Button>
      </form>
    </div>
  );
}
