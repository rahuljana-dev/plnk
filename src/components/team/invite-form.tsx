"use client";

import { useActionState, useState } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { submitWithoutReset } from "@/components/submit-without-reset";
import { RoleSelect } from "@/components/team/role-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { FormState } from "@/lib/form";
import { inviteMember } from "@/server/actions/team";

export function InviteForm() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [state, action, pending] = useActionState<FormState, FormData>(
    async (previous, data) => {
      const result = await inviteMember(previous, data);
      if (result.message) setEmail("");
      return result;
    },
    {},
  );

  return (
    <div className="grid gap-3">
      <FormMessage state={state} />
      <form
        action={action}
        onSubmit={submitWithoutReset(action)}
        className="flex flex-col gap-3 sm:flex-row sm:items-start"
        noValidate
      >
        <div className="flex-1">
          <FormField
            label="Email address"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            errors={state.fieldErrors?.email}
          />
        </div>
        <div className="grid gap-2 sm:w-36">
          <Label htmlFor="role">Role</Label>
          <RoleSelect id="role" name="role" value={role} onChange={setRole} />
        </div>
        <Button type="submit" className="sm:mt-[22px]" disabled={pending}>
          {pending ? "Inviting…" : "Invite"}
        </Button>
      </form>
    </div>
  );
}
