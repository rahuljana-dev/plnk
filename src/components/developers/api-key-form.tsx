"use client";

import { useActionState } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { CopyButton } from "@/components/links/copy-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { createApiKey, type KeyState } from "@/server/actions/developers";

export function ApiKeyForm() {
  const [state, action, pending] = useActionState<KeyState, FormData>(createApiKey, {});

  return (
    <div className="grid gap-3">
      <FormMessage state={state} />
      {state.key && (
        <Alert role="status">
          <AlertDescription className="grid gap-2">
            <span className="font-medium text-foreground">
              Copy your key now. It won&apos;t be shown again.
            </span>
            <code className="font-mono text-sm break-all text-foreground">{state.key}</code>
            <span>
              <CopyButton value={state.key} message="Key copied" />
            </span>
          </AlertDescription>
        </Alert>
      )}
      <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-start" noValidate>
        <div className="flex-1">
          <FormField
            label="Key name"
            name="name"
            maxLength={60}
            placeholder="My script"
            defaultValue={state.values?.name}
            errors={state.fieldErrors?.name}
          />
        </div>
        <Button type="submit" className="sm:mt-[22px]" disabled={pending}>
          {pending ? "Creating…" : "Create key"}
        </Button>
      </form>
    </div>
  );
}
