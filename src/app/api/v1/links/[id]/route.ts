import type { NextRequest } from "next/server";

import { apiUpdateLink } from "@/lib/api-schemas";
import { updateLinkSchema } from "@/lib/validations";
import {
  apiError,
  apiResponse,
  authenticate,
  invalidInput,
  isId,
  notFoundError,
  readJson,
} from "@/server/api";
import { linkPayload, notifyLinks } from "@/server/webhooks";

type Context = RouteContext<"/api/v1/links/[id]">;

export async function GET(request: NextRequest, { params }: Context) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isId(id)) return notFoundError();

  const { data, error } = await auth.admin
    .from("links")
    .select("*")
    .eq("workspace_id", auth.workspaceId)
    .eq("id", id)
    .maybeSingle();
  if (error) return apiError(500, "server_error", "Could not load the link.");

  return data ? apiResponse({ data: linkPayload(data) }) : notFoundError();
}

/** Changes only the fields that are sent. */
export async function PATCH(request: NextRequest, { params }: Context) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isId(id)) return notFoundError();

  const body = apiUpdateLink.safeParse(await readJson(request));
  if (!body.success) return invalidInput(body.error);
  const { is_active, ...fields } = body.data;
  // null clears a field, which the form rules express as an empty string.
  const parsed = updateLinkSchema.partial().safeParse(
    Object.fromEntries(
      Object.entries(fields)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, value ?? ""]),
    ),
  );
  if (!parsed.success) return invalidInput(parsed.error);

  const changes = { ...parsed.data, ...(is_active === undefined ? {} : { is_active }) };
  if (!Object.keys(changes).length) {
    return apiError(422, "invalid_request", "Send at least one field to change.");
  }

  const { data, error } = await auth.admin
    .from("links")
    .update(changes)
    .eq("workspace_id", auth.workspaceId)
    .eq("id", id)
    .select("*");
  if (error?.code === "23503") {
    return apiError(422, "invalid_request", "Campaign not found.");
  }
  if (error) return apiError(500, "server_error", "Could not change the link.");
  if (!data.length) return notFoundError();

  notifyLinks("link.updated", data);
  return apiResponse({ data: linkPayload(data[0]) });
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isId(id)) return notFoundError();

  const { data, error } = await auth.admin
    .from("links")
    .delete()
    .eq("workspace_id", auth.workspaceId)
    .eq("id", id)
    .select("*");
  if (error) return apiError(500, "server_error", "Could not delete the link.");
  if (!data.length) return notFoundError();

  notifyLinks("link.deleted", data);
  return new Response(null, { status: 204 });
}
