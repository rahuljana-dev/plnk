import type { Metadata } from "next";

import { ConfirmDelete } from "@/components/confirm-delete";
import { ApiKeyForm } from "@/components/developers/api-key-form";
import { WebhookForm } from "@/components/developers/webhook-form";
import { WebhookTools } from "@/components/developers/webhook-tools";
import { PageHeader } from "@/components/page-header";
import { APP_URL } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { deleteApiKey, deleteWebhook } from "@/server/actions/developers";
import { listDeveloperSettings } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Developers" };

const card = "grid gap-4 rounded-xl border bg-card p-5 sm:p-6";
const block = "overflow-x-auto rounded-md bg-muted p-4 font-mono text-xs leading-relaxed";

export default async function DevelopersPage() {
  const { workspace, canManage } = await requireWorkspace();

  if (!canManage) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Developers" />
        <p className={card}>
          Only owners and admins of {workspace.name} can manage API keys and webhooks.
        </p>
      </div>
    );
  }

  const { keys, webhooks } = await listDeveloperSettings();

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <PageHeader title="Developers" />

      <section className={card}>
        <div>
          <h2 className="text-base font-medium">API keys</h2>
          <p className="text-sm text-muted-foreground">
            A key can read, create, change and delete every link in {workspace.name}.
            Keep it secret.
          </p>
        </div>
        <ApiKeyForm />
        {keys.length > 0 && (
          <ul className="divide-y border-t">
            {keys.map((key) => (
              <li key={key.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate font-medium">{key.name}</p>
                  <p className="text-sm text-muted-foreground">
                    <code className="font-mono">{key.prefix}…</code> · created{" "}
                    {formatDate(key.created_at)} ·{" "}
                    {key.last_used_at ? `last used ${formatDate(key.last_used_at)}` : "never used"}
                  </p>
                </div>
                <ConfirmDelete
                  label="Revoke"
                  title={`Revoke ${key.name}?`}
                  description="Anything using this key stops working."
                  success="Key revoked"
                  action={deleteApiKey.bind(null, key.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <div>
          <h2 className="text-base font-medium">Webhooks</h2>
          <p className="text-sm text-muted-foreground">
            Inbit sends a signed POST request when something happens. Each event is
            sent once, with a 5 second timeout and no retries.
          </p>
        </div>
        <WebhookForm />
        {webhooks.length > 0 && (
          <ul className="divide-y border-t">
            {webhooks.map((hook) => (
              <li key={hook.id} className="grid gap-2 py-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium break-all">{hook.url}</p>
                    <p className="text-sm text-muted-foreground">{hook.events.join(", ")}</p>
                    <p className="text-sm text-muted-foreground">
                      {hook.last_attempt_at
                        ? `Last delivery: ${hook.last_status} on ${formatDate(hook.last_attempt_at)}`
                        : "Nothing sent yet"}
                    </p>
                  </div>
                  <ConfirmDelete
                    title="Delete this webhook?"
                    description="No more events are sent to this address."
                    success="Webhook deleted"
                    action={deleteWebhook.bind(null, hook.id)}
                  />
                </div>
                <WebhookTools id={hook.id} secret={hook.secret} />
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted-foreground">
          To verify a request, compute HMAC-SHA256 of{" "}
          <code className="font-mono">{"<t>.<raw body>"}</code> with the signing secret
          and compare it with <code className="font-mono">v1</code> in the{" "}
          <code className="font-mono">X-Inbit-Signature</code> header.
        </p>
      </section>

      <section className={card}>
        <h2 className="text-base font-medium">API reference</h2>
        <p className="text-sm">
          Base address <code className="font-mono">{APP_URL}/api/v1</code>. Up to 120
          requests a minute for each key.
        </p>
        <pre className={block}>{`GET    /links?page=1&limit=20
POST   /links
GET    /links/{id}
PATCH  /links/{id}
DELETE /links/{id}
GET    /links/{id}/analytics?days=30`}</pre>
        <pre className={block}>{`curl ${APP_URL}/api/v1/links \\
  -H "Authorization: Bearer $INBIT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"destination_url": "https://example.com", "back_half": "my-link"}'`}</pre>
        <p className="text-sm text-muted-foreground">
          Body fields: <code className="font-mono">destination_url</code>,{" "}
          <code className="font-mono">title</code>,{" "}
          <code className="font-mono">expires_at</code> (ISO 8601),{" "}
          <code className="font-mono">campaign_id</code>;{" "}
          <code className="font-mono">back_half</code> when creating and{" "}
          <code className="font-mono">is_active</code> when changing.
        </p>
      </section>
    </div>
  );
}
