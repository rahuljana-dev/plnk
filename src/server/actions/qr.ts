"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { databaseMessage } from "@/lib/database-errors";
import { qrStyleSchema, type QrStyle } from "@/lib/qr-style";
import { requireWorkspace } from "@/server/workspace";

/** Creates the link's QR code, or restyles the existing one. */
export async function saveQrCode(linkId: string, style: QrStyle) {
  const { supabase } = await requireWorkspace();
  const parsed = qrStyleSchema.safeParse(style);
  if (!z.guid().safeParse(linkId).success) return { error: "Link not found." };
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const updated = await supabase
    .from("qr_codes")
    .update(parsed.data)
    .eq("link_id", linkId)
    .select("link_id");
  let error = updated.error;

  if (!error && !updated.data?.length) {
    error = (
      await supabase.from("qr_codes").insert({ link_id: linkId, ...parsed.data })
    ).error;
  }
  if (error) {
    return { error: databaseMessage(error, "Could not save the QR code.") };
  }

  revalidatePath("/dashboard", "layout");
  return { error: null };
}

export async function deleteQrCode(linkId: string) {
  const { supabase } = await requireWorkspace();
  if (!z.guid().safeParse(linkId).success) return { ok: false };

  const { data, error } = await supabase
    .from("qr_codes")
    .delete()
    .eq("link_id", linkId)
    .select("link_id");

  revalidatePath("/dashboard", "layout");
  return { ok: !error && data.length > 0 };
}
