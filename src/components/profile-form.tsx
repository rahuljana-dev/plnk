"use client";

import { useActionState } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/form";
import { updateProfile } from "@/server/actions/auth";

export function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {});

  return (
    <form action={action} className="grid gap-5 rounded-xl border bg-card p-5 sm:p-6" noValidate>
      <h2 className="text-base font-medium">Profile</h2>
      <FormMessage state={state} />
      <FormField
        label="Name"
        name="full_name"
        autoComplete="name"
        defaultValue={state.values?.full_name ?? fullName}
        errors={state.fieldErrors?.full_name}
      />
      <FormField label="Email" name="email" value={email} disabled readOnly />
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
