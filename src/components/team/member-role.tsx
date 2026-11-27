"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { RoleSelect } from "@/components/team/role-select";
import { changeRole } from "@/server/actions/team";

export function MemberRole({
  userId,
  role,
  name,
}: {
  userId: string;
  role: string;
  name: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="w-32">
      <RoleSelect
        label={`Role of ${name}`}
        value={role}
        disabled={pending}
        onChange={(next) =>
          startTransition(async () => {
            const { ok } = await changeRole(userId, next);
            if (ok) toast.success("Role updated");
            else toast.error("Something went wrong. Please try again.");
          })
        }
      />
    </div>
  );
}
