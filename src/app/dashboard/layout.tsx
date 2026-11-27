import { Logo } from "@/components/layout/logo";
import { MobileNav, Sidebar } from "@/components/layout/nav";
import { UserMenu } from "@/components/layout/user-menu";
import { requireWorkspace } from "@/server/workspace";

// Every dashboard page depends on the signed-in user.
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  const { supabase, userId, email, workspace, workspaces, canEdit } =
    await requireWorkspace();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .maybeSingle();
  const nav = {
    workspace: workspace.id,
    workspaces: workspaces.map(({ id, name }) => ({ id, name })),
    canEdit,
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar {...nav} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-card px-4 sm:px-6">
          <MobileNav {...nav} />
          <Logo href="/dashboard" className="md:hidden" />
          <div className="ml-auto">
            <UserMenu name={profile?.full_name || email} email={email} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
