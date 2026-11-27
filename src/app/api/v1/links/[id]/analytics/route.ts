import type { NextRequest } from "next/server";
import { z } from "zod";

import {
  apiError,
  apiResponse,
  authenticate,
  isId,
  notFoundError,
} from "@/server/api";

const daysSchema = z.coerce.number().int().min(1).max(365).catch(30);

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/v1/links/[id]/analytics">,
) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isId(id)) return notFoundError();

  const link = await auth.admin
    .from("links")
    .select("id")
    .eq("workspace_id", auth.workspaceId)
    .eq("id", id)
    .maybeSingle();
  if (link.error) return apiError(500, "server_error", "Could not load analytics.");
  if (!link.data) return notFoundError();

  const { data, error } = await auth.admin.rpc("api_analytics", {
    p_workspace_id: auth.workspaceId,
    p_link_id: id,
    p_days: daysSchema.parse(request.nextUrl.searchParams.get("days") ?? undefined),
  });
  if (error) return apiError(500, "server_error", "Could not load analytics.");

  return apiResponse({ data });
}
