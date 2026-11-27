import "server-only";

import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";

export const hashApiKey = (key: string) =>
  createHash("sha256").update(key).digest("hex");

export function apiError(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string[] | undefined>,
) {
  return Response.json(
    { error: { code, message, ...(fields ? { fields } : {}) } },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...(status === 429 ? { "Retry-After": "60" } : {}),
      },
    },
  );
}

export const apiResponse = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const invalidInput = (error: z.ZodError) =>
  apiError(422, "invalid_request", "Check the request body.", z.flattenError(error).fieldErrors);

export const notFoundError = () => apiError(404, "not_found", "Link not found.");

/**
 * Checks the bearer key and counts the request. The returned client bypasses
 * row level security: filter every query by `workspaceId`.
 */
export async function authenticate(request: NextRequest) {
  const unauthorized = apiError(401, "unauthorized", "Send a valid API key as a Bearer token.");
  const key = request.headers.get("authorization")?.match(/^Bearer (ink_[A-Za-z0-9_-]{20,100})$/)?.[1];
  if (!key) return { response: unauthorized };

  const admin = createAdminClient();
  if (!admin) return { response: apiError(503, "unavailable", "The API isn't configured.") };

  const { data, error } = await admin.rpc("use_api_key", { p_key_hash: hashApiKey(key) });
  if (error) {
    console.error("API key check failed:", error.message);
    return { response: apiError(500, "server_error", "Something went wrong.") };
  }
  const match = data[0];
  if (!match) return { response: unauthorized };
  if (!match.allowed) {
    return { response: apiError(429, "rate_limited", "At most 120 requests a minute.") };
  }

  return { admin, workspaceId: match.workspace_id, userId: match.user_id };
}

export async function readJson(request: NextRequest) {
  try {
    const text = await request.text();
    return text.length > 20_000 ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
}

export const isId = (id: string) => z.guid().safeParse(id).success;
