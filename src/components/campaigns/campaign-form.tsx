"use client";

import { useActionState } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/form";
import { createCampaign } from "@/server/actions/campaigns";

export function CampaignForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createCampaign, {});

  return (
    <section className="grid gap-4 rounded-xl border bg-card p-5">
      <FormMessage state={state} />
      <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-start" noValidate>
        <div className="flex-1">
          <FormField
            label="New campaign name"
            name="name"
            maxLength={100}
            defaultValue={state.values?.name}
            errors={state.fieldErrors?.name}
          />
        </div>
        <Button type="submit" className="sm:mt-[22px]" disabled={pending}>
          {pending ? "Creating…" : "Create campaign"}
        </Button>
      </form>
    </section>
  );
}
