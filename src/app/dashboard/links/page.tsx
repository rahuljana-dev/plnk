import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { EmptyState } from "@/components/links/empty-state";
import { LinkCard } from "@/components/links/link-card";
import { LinkFiltersForm } from "@/components/links/link-filters";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { listLinks, PAGE_SIZE, type LinkFilters } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Links" };

const filtersSchema = z.object({
  q: z.string().max(100).catch(""),
  status: z.enum(["all", "active", "disabled", "expired"]).catch("all"),
  sort: z.enum(["newest", "oldest", "clicks"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
});

export default async function LinksPage({ searchParams }: PageProps<"/dashboard/links">) {
  const filters: LinkFilters = filtersSchema.parse(await searchParams);
  const { canEdit } = await requireWorkspace();
  const { links, total } = await listLinks(filters);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(filters.q) || filters.status !== "all" || filters.page > 1;

  const pageHref = (page: number) =>
    `/dashboard/links?${new URLSearchParams({ ...filters, page: String(page) })}`;

  return (
    <>
      <PageHeader title="Links">
        {canEdit && (
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href="/dashboard/links/bulk">Bulk create</Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/links/new">Create link</Link>
            </Button>
          </div>
        )}
      </PageHeader>
      <LinkFiltersForm filters={filters} />

      {links.length ? (
        <div className="grid gap-3">
          {links.map((link) => (
            <LinkCard key={link.id} link={link} canEdit={canEdit} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={filtered ? "No links match these filters" : "No links yet"}
          showCreate={canEdit && !filtered}
        />
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-4">
          {filters.page > 1 && (
            <Button asChild variant="outline">
              <Link href={pageHref(filters.page - 1)}>Previous</Link>
            </Button>
          )}
          <span className="text-sm text-muted-foreground">
            Page {filters.page} of {pages}
          </span>
          {filters.page < pages && (
            <Button asChild variant="outline">
              <Link href={pageHref(filters.page + 1)}>Next</Link>
            </Button>
          )}
        </nav>
      )}
    </>
  );
}
