"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { databaseMessage } from "@/lib/database-errors";
import { invalid, readForm, type FormState } from "@/lib/form";
import { apiKeySchema, webhookSchema } from "@/lib/validations";
import { hashApiKey } from "@/server/api";
import { sendWebhook } from "@/server/webhooks";
import { requireWorkspace } from "@/server/workspace";

const NOT_ALLOWED = "Only owners and admins can do that.";
const refresh = () => revalidatePath("/dashboard/developers");

/** The full key is returned once and never stored. */
export type KeyState = FormState & { key?: string };

export async function createApiKey(
  _state: KeyState,
  formData: FormData,
): Promise<KeyState> {
  const { supabase, workspace, canManage } = await requireWorkspace();
  const values = readForm(formData, ["name"]);
  const parsed = apiKeySchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  if (!canManage) return { error: NOT_ALLOWED, values };

  const key = `ink_${randomBytes(30).toString("base64url")}`;
  const { error } = await supabase.from("api_keys").insert({
    workspace_id: workspace.id,
    name: parsed.data.name,
    prefix: key.slice(0, 10),
    key_hash: hashApiKey(key),
  });
  if (error) {
    return { error: databaseMessage(error, "Could not create the key."), values };
  }

  refresh();
  return { key };
}

export async function deleteApiKey(id: string) {
  const { supabase } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) return { ok: false };

  const { data, error } = await supabase
    .from("api_keys")
    .delete()
    .eq("id", id)
    .select("id");

  refresh();
  return { ok: !error && data.length > 0 };
}

export async function createWebhook(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase, workspace, canManage } = await requireWorkspace();
  const values = readForm(formData, ["url"]);
  const parsed = webhookSchema.safeParse({
    url: values.url,
    events: formData.getAll("events"),
  });
  if (!parsed.success) return invalid(parsed.error, values);
  if (!canManage) return { error: NOT_ALLOWED, values };

  const { error } = await supabase
    .from("webhooks")
    .insert({ ...parsed.data, workspace_id: workspace.id });
  if (error) {
    return { error: databaseMessage(error, "Could not add the webhook."), values };
  }

  refresh();
  return { message: "Webhook added. Send a test to check it." };
}

export async function deleteWebhook(id: string) {
  const { supabase } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) return { ok: false };

  const { data, error } = await supabase
    .from("webhooks")
    .delete()
    .eq("id", id)
    .select("id");

  refresh();
  return { ok: !error && data.length > 0 };
}

export async function testWebhook(id: string) {
  const { supabase, workspace } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) return { status: "Not found" };

  // Row level security only returns this to owners and admins.
  const { data } = await supabase
    .from("webhooks")
    .select("id, url, secret")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .maybeSingle();
  if (!data) return { status: "Not found" };

  const status = await sendWebhook(data, "ping", { message: "Test from Inbit" });
  refresh();
  return { status };
}
