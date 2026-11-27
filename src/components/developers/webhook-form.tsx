"use client";

import { useActionState, useState } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { submitWithoutReset } from "@/components/submit-without-reset";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { FormState } from "@/lib/form";
import { WEBHOOK_EVENTS } from "@/lib/webhook-events";
import { createWebhook } from "@/server/actions/developers";

export function WebhookForm() {
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["link.created"]);
  const [state, action, pending] = useActionState<FormState, FormData>(
    async (previous, data) => {
      const result = await createWebhook(previous, data);
      if (result.message) setUrl("");
      return result;
    },
    {},
  );

  return (
    <div className="grid gap-3">
      <FormMessage state={state} />
      <form action={action} onSubmit={submitWithoutReset(action)} className="grid gap-4" noValidate>
        <FormField
          label="Endpoint URL"
          name="url"
          type="url"
          placeholder="https://example.com/webhooks/inbit"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          errors={state.fieldErrors?.url}
        />
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Events</legend>
          {WEBHOOK_EVENTS.map((name) => (
            <div key={name} className="flex items-center gap-2">
              <Checkbox
                id={name}
                name="events"
                value={name}
                checked={events.includes(name)}
                onCheckedChange={(checked) =>
                  setEvents((current) =>
                    checked === true
                      ? [...current, name]
                      : current.filter((event) => event !== name),
                  )
                }
              />
              <Label htmlFor={name} className="font-mono">{name}</Label>
            </div>
          ))}
          {state.fieldErrors?.events && (
            <p role="alert" className="text-sm text-destructive">{state.fieldErrors.events[0]}</p>
          )}
        </fieldset>
        <Button type="submit" className="w-fit" disabled={pending}>
          {pending ? "Adding…" : "Add webhook"}
        </Button>
      </form>
    </div>
  );
}
