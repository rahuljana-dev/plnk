"use client";

import { Moon } from "lucide-react";
import { useId } from "react";

import { setTheme, useTheme } from "@/components/theme/use-theme";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function ThemeToggle() {
  const id = useId(); // the sidebar and the mobile menu can both be mounted
  const theme = useTheme();

  return (
    <div className="flex h-9 items-center gap-2.5 px-2.5">
      <Moon aria-hidden className="size-4 text-faint" />
      <Label htmlFor={id} className="flex-1 font-normal text-muted-foreground">
        Dark mode
      </Label>
      <Switch
        id={id}
        checked={theme === "dark"}
        onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
      />
    </div>
  );
}
