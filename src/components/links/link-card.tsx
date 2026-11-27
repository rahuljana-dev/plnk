import { CalendarDays, ChartNoAxesColumn, Pencil } from "lucide-react";
import Link from "next/link";

import { CopyButton } from "@/components/links/copy-button";
import { LinkMenu } from "@/components/links/link-menu";
import { ShortLink } from "@/components/links/short-link";
import { StatusBadge } from "@/components/links/status-badge";
import { Button } from "@/components/ui/button";
import type { Link as LinkRow } from "@/lib/database.types";
import { formatDate, formatNumber } from "@/lib/format";
import { linkTitle, shortLabel, shortUrl } from "@/lib/links";

export function LinkCard({ link, canEdit }: { link: LinkRow; canEdit: boolean }) {
  const title = linkTitle(link);
  const href = `/dashboard/links/${link.id}`;

  return (
    <article className="rounded-xl border bg-card p-4 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 flex-1 basis-56 gap-1">
          <h2 className="truncate text-[15px] font-medium">
            <Link href={href} className="underline-offset-4 hover:underline">
              {title}
            </Link>
          </h2>
          <a
            href={shortUrl(link.slug)}
            target="_blank"
            rel="noreferrer"
            className="block truncate text-sm underline-offset-4 hover:underline"
          >
            <ShortLink slug={link.slug} />
          </a>
          <p className="truncate text-[13px] text-muted-foreground">{link.destination_url}</p>
        </div>
        <div className="flex gap-2">
          <CopyButton value={shortUrl(link.slug)} />
          {canEdit && (
            <>
              <Button asChild variant="outline" size="icon-sm">
                <Link href={`${href}/edit`}>
                  <Pencil />
                  <span className="sr-only">Edit {title}</span>
                </Link>
              </Button>
              <LinkMenu id={link.id} label={shortLabel(link.slug)} isActive={link.is_active} />
            </>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 font-mono text-xs text-faint">
        <Link href={href} className="flex items-center gap-1.5 transition-colors hover:text-foreground">
          <ChartNoAxesColumn className="size-4" />
          {formatNumber(link.click_count)}{" "}
          {link.click_count === 1 ? "engagement" : "engagements"}
        </Link>
        <span className="flex items-center gap-1.5">
          <CalendarDays className="size-4" />
          {formatDate(link.created_at)}
        </span>
        <StatusBadge link={link} />
      </div>
    </article>
  );
}
