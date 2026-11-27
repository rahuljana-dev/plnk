import { Link2 } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2 text-lg font-medium", className)}
    >
      <span className="flex size-7 items-center justify-center rounded-full bg-logo text-white">
        <Link2 className="size-4 -rotate-45" />
      </span>
      Inbit
    </Link>
  );
}
