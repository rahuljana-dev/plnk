"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ASSIGNABLE_ROLES, ROLE_NAMES } from "@/lib/roles";

export function RoleSelect({
  value,
  onChange,
  id,
  name,
  label,
  disabled,
}: {
  value: string;
  onChange: (role: string) => void;
  id?: string;
  name?: string;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <Select name={name} value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        id={id}
        aria-label={label}
        className="w-full bg-card px-3"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {ASSIGNABLE_ROLES.map((role) => (
          <SelectItem key={role} value={role} className="py-2">
            {ROLE_NAMES[role]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
