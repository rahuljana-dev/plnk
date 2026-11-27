"use server";

import { revalidatePath } from "next/cache";

import { BULK_LIMIT, parseBulkRows } from "@/lib/csv";
import { databaseMessage } from "@/lib/database-errors";
import type { Link } from "@/lib/database.types";
import { shortUrl } from "@/lib/links";
import { DEFAULT_QR_STYLE } from "@/lib/qr-style";
import { createLinkSchema } from "@/lib/validations";
import { notifyLinks } from "@/server/webhooks";
import { requireWorkspace } from "@/server/workspace";

export type BulkResult = {
  url: string;
  shortUrl?: string;
  error?: string;
};

export type BulkState = {
  error?: string;
  results?: BulkResult[];
  text?: string;
};

export async function createBulk(
  _state: BulkState,
  formData: FormData,
): Promise<BulkState> {
  const { supabase, workspace, canEdit } = await requireWorkspace();
  if (!canEdit) return { error: "Your role in this workspace doesn't allow that." };
  const text = String(formData.get("rows") ?? "");
  const withQr = formData.get("create_qr") === "on";

  const rows = parseBulkRows(text);
  if (!rows.length) return { error: "Add at least one URL.", text };
  if (rows.length > BULK_LIMIT) {
    return { error: `Add at most ${BULK_LIMIT} rows at a time. You added ${rows.length}.`, text };
  }

  const results: BulkResult[] = [];
  const created: Link[] = [];
  // Once the rate limit is reached, the remaining rows would fail the same way.
  let stopped: string | null = null;

  for (const row of rows) {
    if (stopped) {
      results.push({ url: row.url, error: stopped });
      continue;
    }

    const parsed = createLinkSchema.safeParse({
      destination_url: row.url,
      title: row.title,
      slug: row.slug,
      expires_at: "",
      campaign_id: "",
    });
    if (!parsed.success) {
      results.push({ url: row.url, error: parsed.error.issues[0].message });
      continue;
    }

    const { slug, ...link } = parsed.data;
    const { data, error } = await supabase
      .from("links")
      .insert({ ...link, workspace_id: workspace.id, ...(slug ? { slug } : {}) })
      .select("*")
      .single();

    if (error) {
      const message =
        error.code === "23505"
          ? "That back-half is already taken."
          : databaseMessage(error, "Could not create this link.");
      if (error.message.includes("rate_limit")) stopped = message;
      results.push({ url: row.url, error: message });
      continue;
    }

    created.push(data);
    const result: BulkResult = { url: row.url, shortUrl: shortUrl(data.slug) };
    if (withQr) {
      const qr = await supabase
        .from("qr_codes")
        .insert({ link_id: data.id, ...DEFAULT_QR_STYLE });
      if (qr.error) result.error = "Link created, but not its QR code.";
    }
    results.push(result);
  }

  notifyLinks("link.created", created);
  revalidatePath("/dashboard", "layout");
  return { results };
}
