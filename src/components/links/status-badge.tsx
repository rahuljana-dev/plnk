import { Badge } from "@/components/ui/badge";
import type { Link } from "@/lib/database.types";
import { getLinkStatus } from "@/lib/links";

/** Shown only when a link is not working. */
export function StatusBadge({ link }: { link: Link }) {
  const status = getLinkStatus(link);
  if (status === "active") return null;

  return (
    <Badge variant={status === "expired" ? "destructive" : "secondary"}>
      {status === "expired" ? "Expired" : "Disabled"}
    </Badge>
  );
}
