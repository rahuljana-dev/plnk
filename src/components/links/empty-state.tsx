import Link from "next/link";

import { ShortLink } from "@/components/links/short-link";
import { Button } from "@/components/ui/button";

export function EmptyState({
  title,
  showCreate = true,
}: {
  title: string;
  showCreate?: boolean;
}) {
  return (
    <div className="grid justify-items-center gap-3 rounded-xl border border-dashed px-4 py-12 text-center">
      <ShortLink slug="your-link" className="text-sm" />
      <p className="text-[15px] font-medium">{title}</p>
      {showCreate && (
        <Button asChild variant="outline">
          <Link href="/dashboard/links/new">Create a link</Link>
        </Button>
      )}
    </div>
  );
}
