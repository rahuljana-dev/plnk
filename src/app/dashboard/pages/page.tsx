import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ConfirmDelete } from "@/components/confirm-delete";
import { CopyButton } from "@/components/links/copy-button";
import { ShortLink } from "@/components/links/short-link";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_URL } from "@/lib/env";
import { formatNumber } from "@/lib/format";
import { deletePage } from "@/server/actions/pages";
import { listPages } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesPage() {
  const { canEdit } = await requireWorkspace();
  const pages = await listPages();

  return (
    <div className="grid gap-3">
      <PageHeader title="Pages">
        {canEdit && (
          <Button asChild>
            <Link href="/dashboard/pages/new">Create page</Link>
          </Button>
        )}
      </PageHeader>

      {pages.map((page) => {
        const url = `${APP_URL}/p/${page.slug}`;

        return (
          <article key={page.id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
            <div className="min-w-0 flex-1 basis-56">
              <h2 className="truncate text-[15px] font-medium">{page.title}</h2>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="block truncate text-sm underline-offset-4 hover:underline"
              >
                <ShortLink slug={page.slug} host={url.replace(/^https?:\/\//, "").slice(0, -page.slug.length)} />
              </a>
              <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                {formatNumber(page.view_count)} {page.view_count === 1 ? "view" : "views"}
                {!page.is_published && <Badge variant="secondary">Not published</Badge>}
              </p>
            </div>
            <div className="flex gap-2">
              <CopyButton value={url} />
              {canEdit && (
                <>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/dashboard/pages/${page.id}`}>
                      <Pencil /> Edit
                    </Link>
                  </Button>
                  <ConfirmDelete
                    title="Delete this page?"
                    description="Its address stops working. This can't be undone."
                    success="Page deleted"
                    action={deletePage.bind(null, page.id)}
                  />
                </>
              )}
            </div>
          </article>
        );
      })}

      {!pages.length && (
        <p className="rounded-xl border border-dashed bg-card px-4 py-12 text-center font-medium">
          No pages yet. A page is one address that lists several of your links.
        </p>
      )}
    </div>
  );
}
