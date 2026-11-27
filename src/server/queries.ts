import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { requireWorkspace } from "@/server/workspace";

export const PAGE_SIZE = 10;

export type LinkFilters = {
  q: string;
  status: "all" | "active" | "disabled" | "expired";
  sort: "newest" | "oldest" | "clicks";
  page: number;
};

export async function listLinks(
  { q, status, sort, page }: LinkFilters,
  campaignId?: string,
) {
  const { supabase, workspace } = await requireWorkspace();
  let query = supabase
    .from("links")
    .select("*", { count: "exact" })
    .eq("workspace_id", workspace.id);
  if (campaignId) query = query.eq("campaign_id", campaignId);

  // Strip characters that have meaning inside a PostgREST filter.
  const term = q.replace(/[,()"\\%*:]/g, " ").trim();
  if (term) {
    query = query.or(
      ["title", "slug", "destination_url"]
        .map((column) => `${column}.ilike.%${term}%`)
        .join(","),
    );
  }

  const now = new Date().toISOString();
  if (status === "disabled") query = query.eq("is_active", false);
  if (status === "expired") {
    query = query.eq("is_active", true).lte("expires_at", now);
  }
  if (status === "active") {
    query = query
      .eq("is_active", true)
      .or(`expires_at.is.null,expires_at.gt.${now}`);
  }

  if (sort === "clicks") {
    query = query.order("click_count", { ascending: false });
  }
  query = query.order("created_at", { ascending: sort === "oldest" });

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);
  // PGRST103: the requested page is past the last row.
  if (error?.code === "PGRST103") return { links: [], total: 0 };
  if (error) throw new Error("Could not load your links.");

  return { links: data, total: count ?? 0 };
}

export async function getLink(id: string) {
  const { supabase, workspace } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) notFound();

  const { data, error } = await supabase
    .from("links")
    .select("*")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load this link.");
  if (!data) notFound();

  return data;
}

const point = z.object({ label: z.string(), clicks: z.number() });

const analyticsSchema = z.object({
  days: z.number(),
  total: z.number(),
  scans: z.number(),
  series: z.array(z.object({ date: z.string(), clicks: z.number() })),
  breakdowns: z.record(z.string(), z.array(point)),
});

export type Analytics = z.infer<typeof analyticsSchema>;

export async function getAnalytics(
  days: number,
  scope: { linkId?: string; campaignId?: string } = {},
) {
  const { supabase, workspace } = await requireWorkspace();
  const { data, error } = await supabase.rpc("get_analytics", {
    p_workspace_id: workspace.id,
    p_days: days,
    ...(scope.linkId ? { p_link_id: scope.linkId } : {}),
    ...(scope.campaignId ? { p_campaign_id: scope.campaignId } : {}),
  });
  if (error) throw new Error("Could not load analytics.");

  return analyticsSchema.parse(data);
}

export async function listCampaigns() {
  const { supabase, workspace } = await requireWorkspace();
  const { data, error } = await supabase
    .from("campaigns")
    .select("*, links(count)")
    .eq("workspace_id", workspace.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load your campaigns.");

  return data.map(({ links, ...campaign }) => ({
    ...campaign,
    linkCount: (links as unknown as { count: number }[])[0]?.count ?? 0,
  }));
}

export async function getCampaign(id: string) {
  const { supabase, workspace } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) notFound();

  const { data, error } = await supabase
    .from("campaigns")
    .select("*")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load this campaign.");
  if (!data) notFound();

  return data;
}

export async function findQrCode(linkId: string) {
  const { supabase } = await requireWorkspace();
  const { data, error } = await supabase
    .from("qr_codes")
    .select("*")
    .eq("link_id", linkId)
    .maybeSingle();
  if (error) throw new Error("Could not load this QR code.");

  return data;
}

export async function listQrCodes(page: number) {
  const { supabase, workspace } = await requireWorkspace();
  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await supabase
    .from("qr_codes")
    .select("*, link:links!inner(*)", { count: "exact" })
    .eq("link.workspace_id", workspace.id)
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (error?.code === "PGRST103") return { codes: [], total: 0 };
  if (error) throw new Error("Could not load your QR codes.");

  return { codes: data, total: count ?? 0 };
}

export async function listPages() {
  const { supabase, workspace } = await requireWorkspace();
  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .eq("workspace_id", workspace.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load your pages.");

  return data;
}

export async function getPage(id: string) {
  const { supabase, workspace } = await requireWorkspace();
  if (!z.guid().safeParse(id).success) notFound();

  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load this page.");
  if (!data) notFound();

  return data;
}

export async function listTeam() {
  const { supabase, workspace, canManage } = await requireWorkspace();
  const [members, invites] = await Promise.all([
    supabase.rpc("list_members", { p_workspace_id: workspace.id }),
    canManage
      ? supabase
          .from("workspace_invites")
          .select("*")
          .eq("workspace_id", workspace.id)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false })
      : null,
  ]);
  if (members.error || invites?.error) throw new Error("Could not load your team.");

  return { members: members.data, invites: invites?.data ?? [] };
}

export async function listDeveloperSettings() {
  const { supabase, workspace } = await requireWorkspace();
  const [keys, webhooks] = await Promise.all([
    supabase
      .from("api_keys")
      .select("id, name, prefix, last_used_at, created_at")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("webhooks")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false }),
  ]);
  if (keys.error || webhooks.error) throw new Error("Could not load developer settings.");

  return { keys: keys.data, webhooks: webhooks.data };
}
