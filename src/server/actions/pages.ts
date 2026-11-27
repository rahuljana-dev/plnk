"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { databaseMessage } from "@/lib/database-errors";
import { invalid, readForm, type FormState } from "@/lib/form";
import { pageSchema } from "@/lib/validations";
import { requireWorkspace } from "@/server/workspace";

function readPage(formData: FormData) {
  const values = readForm(formData, [
    "slug", "title", "description", "buttons", "background", "accent", "is_published",
  ]);
  let buttons: unknown = [];
  try {
    buttons = JSON.parse(values.buttons || "[]");
  } catch {
    buttons = null;
  }
  return pageSchema.safeParse({
    ...values,
    buttons,
    is_published: values.is_published === "yes",
  });
}

const failed = (error: { code?: string; message: string }): FormState =>
  error.code === "23505"
    ? { fieldErrors: { slug: ["That address is already taken."] } }
    : { error: databaseMessage(error, "Could not save the page.") };

export async function createPage(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase, workspace } = await requireWorkspace();
  const parsed = readPage(formData);
  if (!parsed.success) return invalid(parsed.error, {});

  const { error } = await supabase
    .from("pages")
    .insert({ ...parsed.data, workspace_id: workspace.id });
  if (error) return failed(error);

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/pages");
}

export async function updatePage(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase } = await requireWorkspace();
  const parsed = readPage(formData);
  if (!parsed.success) return invalid(parsed.error, {});
  if (!z.guid().safeParse(id).success) return { error: "Page not found." };

  const { data, error } = await supabase
    .from("pages")
    .update(parsed.data)
    .eq("id", id)
    .select("id");
  if (error) return failed(error);
  if (!data.length) return { error: "Could not save the page." };

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/pages");
}

export async function deletePage(id: string) {
  const { supabase } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) return { ok: false };

  const { data, error } = await supabase
    .from("pages")
    .delete()
    .eq("id", id)
    .select("id");

  revalidatePath("/dashboard", "layout");
  return { ok: !error && data.length > 0 };
}
