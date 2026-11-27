import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import { after } from "next/server";

import type { Link } from "@/lib/database.types";
import { shortUrl } from "@/lib/links";
import { createAdminClient } from "@/lib/supabase/admin";
import type { WebhookEvent } from "@/lib/webhook-events";
import { safePost } from "@/server/safe-post";

/** The public shape of a link, used by webhooks and the REST API. */
export const linkPayload = (link: Link) => ({
  id: link.id,
  short_url: shortUrl(link.slug),
  back_half: link.slug,
  destination_url: link.destination_url,
  title: link.title,
  is_active: link.is_active,
  expires_at: link.expires_at,
  campaign_id: link.campaign_id,
  clicks: link.click_count,
  created_at: link.created_at,
  updated_at: link.updated_at,
});

type Target = { id: string; url: string; secret: string };

/** Signs and sends one event, and notes how it went. */
export async function sendWebhook(target: Target, event: string, data: unknown) {
  const body = JSON.stringify({
    id: randomUUID(),
    event,
    created_at: new Date().toISOString(),
    data,
  });
  const time = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", target.secret)
    .update(`${time}.${body}`)
    .digest("hex");
  const status = await safePost(target.url, body, {
    "Content-Type": "application/json",
    "User-Agent": "Inbit-Webhooks/1",
    "X-Inbit-Event": event,
    "X-Inbit-Signature": `t=${time},v1=${signature}`,
  });

  await createAdminClient()
    ?.from("webhooks")
    .update({ last_status: status, last_attempt_at: new Date().toISOString() })
    .eq("id", target.id);
  return status;
}

/** Delivers one event per item to every subscribed webhook. No retries. */
export async function deliver(
  workspaceId: string,
  event: WebhookEvent,
  items: unknown[],
) {
  const admin = createAdminClient();
  if (!admin || !items.length) return;

  const { data: targets, error } = await admin
    .from("webhooks")
    .select("id, url, secret")
    .eq("workspace_id", workspaceId)
    .contains("events", [event]);
  if (error) return console.error("Webhooks not loaded:", error.message);

  const jobs = items.flatMap((item) =>
    targets.map((target) => () => sendWebhook(target, event, item)),
  );
  for (let i = 0; i < jobs.length; i += 10) {
    await Promise.allSettled(jobs.slice(i, i + 10).map((job) => job()));
  }
}

/** Queues link events to go out after the response has been sent. */
export function notifyLinks(event: WebhookEvent, links: Link[]) {
  if (!links.length) return;
  const workspaceId = links[0].workspace_id;
  after(() => deliver(workspaceId, event, links.map((link) => ({ link: linkPayload(link) }))));
}
