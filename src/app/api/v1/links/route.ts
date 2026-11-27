import type { NextRequest } from "next/server";
import { z } from "zod";

import { apiCreateLink } from "@/lib/api-schemas";
import { createLinkSchema } from "@/lib/validations";
import {
  apiError,
  apiResponse,
  authenticate,
  invalidInput,
  readJson,
} from "@/server/api";
import { linkPayload, notifyLinks } from "@/server/webhooks";

const paging = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  limit: z.coerce.number().int().min(1).max(100).catch(20),
});

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;

  const { page, limit } = paging.parse(Object.fromEntries(request.nextUrl.searchParams));
  const from = (page - 1) * limit;
  const { data, count, error } = await auth.admin
    .from("links")
    .select("*", { count: "exact" })
    .eq("workspace_id", auth.workspaceId)
    .order("created_at", { ascending: false })
    .range(from, from + limit - 1);
  if (error && error.code !== "PGRST103") {
    return apiError(500, "server_error", "Could not list links.");
  }

  return apiResponse({
    data: (data ?? []).map(linkPayload),
    page,
    limit,
    total: count ?? 0,
  });
}

export async function POST(request: NextRequest) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;

  const body = apiCreateLink.safeParse(await readJson(request));
  if (!body.success) return invalidInput(body.error);
  const parsed = createLinkSchema.safeParse({
    destination_url: body.data.destination_url,
    slug: body.data.back_half ?? "",
    title: body.data.title ?? "",
    expires_at: body.data.expires_at ?? "",
    campaign_id: body.data.campaign_id ?? "",
  });
  if (!parsed.success) return invalidInput(parsed.error);

  const { slug, ...link } = parsed.data;
  if (link.expires_at && new Date(link.expires_at) <= new Date()) {
    return apiError(422, "invalid_request", "expires_at must be in the future.");
  }

  const { data, error } = await auth.admin
    .from("links")
    .insert({
      ...link,
      ...(slug ? { slug } : {}),
      workspace_id: auth.workspaceId,
      user_id: auth.userId,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return apiError(409, "back_half_taken", "That back-half is already taken.");
    }
    if (error.code === "23503") {
      return apiError(422, "invalid_request", "Campaign not found.");
    }
    if (error.message.includes("rate_limit")) {
      return apiError(429, "rate_limited", "At most 120 new links a minute.");
    }
    console.error("API link creation failed:", error.message);
    return apiError(500, "server_error", "Could not create the link.");
  }

  notifyLinks("link.created", [data]);
  return apiResponse({ data: linkPayload(data) }, 201);
}
