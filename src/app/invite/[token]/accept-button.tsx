"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/form";
import { acceptInvite } from "@/server/actions/team";

export function AcceptButton({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState>(
    () => acceptInvite(token),
    {},
  );

  return (
    <form action={action} className="grid gap-3">
      <FormMessage state={state} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Joining…" : "Accept invitation"}
      </Button>
    </form>
  );
}
