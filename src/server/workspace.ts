import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { canEdit, canManage, WORKSPACE_COOKIE } from "@/lib/roles";
import { requireUser } from "@/server/auth";

/**
 * The signed-in user plus the workspace they are working in. Row level
 * security enforces the role; the flags here only shape the interface.
 */
export const requireWorkspace = cache(async () => {
  const user = await requireUser();
  const { data, error } = await user.supabase
    .from("workspace_members")
    .select("role, workspace:workspaces!inner(id, name, is_personal, created_at)")
    .eq("user_id", user.userId);
  if (error || !data.length) {
    throw new Error("Could not load your workspaces. Run the latest database migration.");
  }

  const workspaces = data
    .map(({ role, workspace }) => ({ ...workspace, role }))
    .sort(
      (a, b) =>
        Number(b.is_personal) - Number(a.is_personal) ||
        a.created_at.localeCompare(b.created_at),
    );
  // A stale or foreign cookie falls back to the personal workspace.
  const chosen = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  const workspace = workspaces.find(({ id }) => id === chosen) ?? workspaces[0];

  return {
    ...user,
    workspace,
    workspaces,
    role: workspace.role,
    canEdit: canEdit(workspace.role),
    canManage: canManage(workspace.role),
  };
});

/** For pages that only make sense to people who can change things. */
export async function requireEditor() {
  const context = await requireWorkspace();
  if (!context.canEdit) redirect("/dashboard");
  return context;
}

export async function selectWorkspace(id: string) {
  (await cookies()).set(WORKSPACE_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
}
