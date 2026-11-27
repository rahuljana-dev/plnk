"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { databaseMessage } from "@/lib/database-errors";
import { invalid, readForm, type FormState } from "@/lib/form";
import { campaignSchema } from "@/lib/validations";
import { requireWorkspace } from "@/server/workspace";

export async function createCampaign(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase, workspace } = await requireWorkspace();
  const values = readForm(formData, ["name"]);
  const parsed = campaignSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { error } = await supabase.from("campaigns").insert({ ...parsed.data, workspace_id: workspace.id });
  if (error?.code === "23505") {
    return { fieldErrors: { name: ["There is already a campaign with this name."] }, values };
  }
  if (error) {
    return { error: databaseMessage(error, "Could not create the campaign."), values };
  }

  revalidatePath("/dashboard", "layout");
  return { message: "Campaign created." };
}

export async function deleteCampaign(id: string) {
  const { supabase } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) return { ok: false };

  const { data, error } = await supabase
    .from("campaigns")
    .delete()
    .eq("id", id)
    .select("id");

  revalidatePath("/dashboard", "layout");
  return { ok: !error && data.length > 0 };
}
