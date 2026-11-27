"use client";

import { useActionState } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/form";
import { createLink } from "@/server/actions/links";

export function QuickCreate() {
  const [state, action, pending] = useActionState<FormState, FormData>(createLink, {});

  return (
    <section className="grid gap-4 rounded-xl border bg-card p-5 sm:p-6">
      <h2 className="text-base font-medium">Quick create</h2>
      <FormMessage state={state} />
      <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-start" noValidate>
        <div className="flex-1">
          <FormField
            label="Enter your destination URL"
            name="destination_url"
            type="url"
            placeholder="https://example.com/my-long-url"
            defaultValue={state.values?.destination_url}
            errors={state.fieldErrors?.destination_url}
          />
        </div>
        <Button type="submit" className="sm:mt-[22px]" disabled={pending}>
          {pending ? "Creating…" : "Create your link"}
        </Button>
      </form>
    </section>
  );
}
