"use client";

import { useActionState, useId } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/form";

/** A single name field, used to create things and to rename them. */
export function NameForm({
  action,
  label,
  button,
  defaultValue,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  label: string;
  button: string;
  defaultValue?: string;
}) {
  const id = useId(); // two of these forms can share a page
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});

  return (
    <div className="grid gap-3">
      <FormMessage state={state} />
      <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-start" noValidate>
        <div className="flex-1">
          <FormField
            label={label}
            id={id}
            name="name"
            maxLength={60}
            defaultValue={state.values?.name ?? defaultValue}
            errors={state.fieldErrors?.name}
          />
        </div>
        <Button type="submit" className="sm:mt-[22px]" disabled={pending}>
          {button}
        </Button>
      </form>
    </div>
  );
}
