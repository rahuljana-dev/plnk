"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { databaseMessage } from "@/lib/database-errors";
import { invalid, readForm, type FormState } from "@/lib/form";
import { ASSIGNABLE_ROLES, WORKSPACE_COOKIE } from "@/lib/roles";
import { inviteSchema, workspaceSchema } from "@/lib/validations";
import { requireUser } from "@/server/auth";
import { requireWorkspace, selectWorkspace } from "@/server/workspace";

const NOT_ALLOWED = "Your role in this workspace doesn't allow that.";
const refresh = () => revalidatePath("/dashboard", "layout");

export async function switchWorkspace(id: string) {
  const { workspaces } = await requireWorkspace();
  if (workspaces.some((workspace) => workspace.id === id)) {
    await selectWorkspace(id);
  }
  refresh();
  redirect("/dashboard");
}

export async function createWorkspace(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase } = await requireUser();
  const values = readForm(formData, ["name"]);
  const parsed = workspaceSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { data, error } = await supabase.rpc("create_workspace", {
    p_name: parsed.data.name,
  });
  if (error) {
    return { error: databaseMessage(error, "Could not create the workspace."), values };
  }

  await selectWorkspace(data);
  refresh();
  redirect("/dashboard/team");
}

export async function renameWorkspace(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase, workspace } = await requireWorkspace();
  const values = readForm(formData, ["name"]);
  const parsed = workspaceSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { data, error } = await supabase
    .from("workspaces")
    .update(parsed.data)
    .eq("id", workspace.id)
    .select("id");
  if (error || !data.length) return { error: NOT_ALLOWED, values };

  refresh();
  return { message: "Name saved.", values };
}

export async function deleteWorkspace(id: string) {
  const { supabase } = await requireUser();
  if (!z.guid().safeParse(id).success) return { ok: false };

  const { data, error } = await supabase
    .from("workspaces")
    .delete()
    .eq("id", id)
    .select("id");

  refresh();
  return { ok: !error && data.length > 0 };
}

export async function inviteMember(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase, workspace, canManage } = await requireWorkspace();
  const values = readForm(formData, ["email", "role"]);
  const parsed = inviteSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  if (!canManage || workspace.is_personal) return { error: NOT_ALLOWED, values };

  const members = await supabase.rpc("list_members", { p_workspace_id: workspace.id });
  if (members.data?.some((m) => m.email.toLowerCase() === parsed.data.email)) {
    return { fieldErrors: { email: ["This person is already a member."] }, values };
  }

  // Inviting again replaces the earlier invitation and its link.
  await supabase
    .from("workspace_invites")
    .delete()
    .eq("workspace_id", workspace.id)
    .eq("email", parsed.data.email);
  const { error } = await supabase
    .from("workspace_invites")
    .insert({ ...parsed.data, workspace_id: workspace.id });
  if (error) {
    return { error: databaseMessage(error, "Could not create the invitation."), values };
  }

  refresh();
  return { message: "Invitation created. Copy its link below and send it to them." };
}

export async function revokeInvite(id: string) {
  const { supabase } = await requireUser();
  if (!z.guid().safeParse(id).success) return { ok: false };

  const { data, error } = await supabase
    .from("workspace_invites")
    .delete()
    .eq("id", id)
    .select("id");

  refresh();
  return { ok: !error && data.length > 0 };
}

export async function changeRole(userId: string, role: string) {
  const { supabase, workspace } = await requireWorkspace();
  const input = z
    .object({ userId: z.guid(), role: z.enum(ASSIGNABLE_ROLES) })
    .safeParse({ userId, role });
  if (!input.success) return { ok: false };

  const { data, error } = await supabase
    .from("workspace_members")
    .update({ role: input.data.role })
    .eq("workspace_id", workspace.id)
    .eq("user_id", userId)
    .select("user_id");

  refresh();
  return { ok: !error && data.length > 0 };
}

/** Removes someone, or leaves the workspace when it is the caller. */
export async function removeMember(workspaceId: string, userId: string) {
  const { supabase, userId: me } = await requireUser();
  const ids = z.tuple([z.guid(), z.guid()]).safeParse([workspaceId, userId]);
  if (!ids.success) return { ok: false };

  const { data, error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .select("user_id");
  const ok = !error && data.length > 0;

  if (ok && userId === me) {
    (await cookies()).delete(WORKSPACE_COOKIE);
  }
  refresh();
  return { ok };
}

export async function acceptInvite(token: string): Promise<FormState> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error) {
    return { error: "This invitation is no longer valid. Ask for a new one." };
  }

  await selectWorkspace(data);
  refresh();
  redirect("/dashboard");
}
