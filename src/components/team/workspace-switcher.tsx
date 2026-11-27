"use client";

import { useTransition } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { switchWorkspace } from "@/server/actions/team";

export type WorkspaceOption = { id: string; name: string };

export function WorkspaceSwitcher({
  current,
  workspaces,
  onSwitch,
}: {
  current: string;
  workspaces: WorkspaceOption[];
  onSwitch?: () => void;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={current}
      disabled={pending}
      onValueChange={(id) => {
        onSwitch?.();
        startTransition(() => switchWorkspace(id));
      }}
    >
      <SelectTrigger
        aria-label="Workspace"
        className="w-full bg-card px-3 font-medium"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {workspaces.map(({ id, name }) => (
          <SelectItem key={id} value={id} className="py-2">
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
