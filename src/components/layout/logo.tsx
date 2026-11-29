import Link from "next/link";

import { cn } from "@/lib/utils";

/** Two joined links. Keep in step with the icons in `src/app`. */
function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-7">
      <rect width="32" height="32" rx="16" className="fill-logo" />
      <g fill="none" stroke="#fff" strokeWidth="2.8" transform="rotate(-45 16 16)">
        <rect x="5" y="12" width="13.5" height="8" rx="4" />
        <rect x="13.5" y="12" width="13.5" height="8" rx="4" />
      </g>
    </svg>
  );
}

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
      <LogoMark />
      Plnk
    </Link>
  );
}
