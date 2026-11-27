import { shortLabel } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * A short link as Inbit writes it everywhere: quiet domain, marked back-half.
 * Pass `host` for addresses that aren't short links, such as landing pages.
 */
export function ShortLink({
  slug,
  host,
  className,
}: {
  slug: string;
  host?: string;
  className?: string;
}) {
  return (
    <span className={cn("font-mono", className)}>
      <span className="text-muted-foreground">
        {host ?? shortLabel(slug).slice(0, -slug.length)}
      </span>
      <span className="font-medium text-brand">{slug}</span>
    </span>
  );
}
