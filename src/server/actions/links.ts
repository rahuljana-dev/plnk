"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { invalid, readForm, type FormState } from "@/lib/form";
import { databaseMessage } from "@/lib/database-errors";
import { DEFAULT_QR_STYLE } from "@/lib/qr-style";
import { createLinkSchema, updateLinkSchema } from "@/lib/validations";
import { notifyLinks } from "@/server/webhooks";
import { requireWorkspace } from "@/server/workspace";

const UNIQUE_VIOLATION = "23505";

export async function createLink(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase, workspace } = await requireWorkspace();
  const values = readForm(formData, [
    "destination_url",
    "title",
    "slug",
    "expires_at",
    "campaign_id",
    "create_qr",
  ]);
  const parsed = createLinkSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { slug, ...link } = parsed.data;
  if (link.expires_at && new Date(link.expires_at) <= new Date()) {
    return {
      fieldErrors: { expires_at: ["Choose a time in the future."] },
      values,
    };
  }

  // Without a custom back-half the database picks a random one.
  const { data, error } = await supabase
    .from("links")
    .insert({ ...link, workspace_id: workspace.id, ...(slug ? { slug } : {}) })
    .select("*")
    .single();

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      return {
        fieldErrors: { slug: ["That back-half is already taken."] },
        values,
      };
    }
    return {
      error: databaseMessage(error, "Could not create the link. Please try again."),
      values,
    };
  }

  // The link stays even if the QR code can't be made.
  let notice = "";
  if (values.create_qr) {
    const qr = await supabase
      .from("qr_codes")
      .insert({ link_id: data.id, ...DEFAULT_QR_STYLE });
    if (qr.error) notice = "?notice=qr";
  }

  notifyLinks("link.created", [data]);
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/links/${data.id}${notice}`);
}

export async function updateLink(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase } = await requireWorkspace();
  const values = readForm(formData, [
    "destination_url",
    "title",
    "expires_at",
    "campaign_id",
  ]);
  const parsed = updateLinkSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  if (!z.guid().safeParse(id).success) return { error: "Link not found." };

  const { data, error } = await supabase
    .from("links")
    .update(parsed.data)
    .eq("id", id)
    .select("*");
  if (error || !data.length) {
    return {
      error: databaseMessage(error, "Could not save your changes."),
      values,
    };
  }

  notifyLinks("link.updated", data);
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/links/${id}`);
}

export async function setLinkActive(id: string, isActive: boolean) {
  const { supabase } = await requireWorkspace();
  const input = z.tuple([z.guid(), z.boolean()]).safeParse([id, isActive]);
  if (!input.success) return { ok: false };

  const { data, error } = await supabase
    .from("links")
    .update({ is_active: isActive })
    .eq("id", id)
    .select("*");

  if (data) notifyLinks("link.updated", data);
  revalidatePath("/dashboard", "layout");
  return { ok: !error && data.length > 0 };
}

export async function deleteLink(id: string) {
  const { supabase } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) return { ok: false };

  const { data, error } = await supabase
    .from("links")
    .delete()
    .eq("id", id)
    .select("*");

  if (data) notifyLinks("link.deleted", data);
  revalidatePath("/dashboard", "layout");
  return { ok: !error && data.length > 0 };
}
