import type { Metadata } from "next";
import Link from "next/link";

import { StatStrip } from "@/components/analytics/stat-strip";
import { EmptyState } from "@/components/links/empty-state";
import { LinkCard } from "@/components/links/link-card";
import { QuickCreate } from "@/components/links/quick-create";
import { PageHeader } from "@/components/page-header";
import { getAnalytics, listLinks } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const { canEdit } = await requireWorkspace();
  const [{ links, total }, analytics] = await Promise.all([
    listLinks({ q: "", status: "all", sort: "newest", page: 1 }),
    getAnalytics(30),
  ]);

  return (
    <div className="grid gap-8">
      <div>
        <PageHeader title="Home" />
        {canEdit && <QuickCreate />}
      </div>

      <StatStrip
        stats={[
          { label: "Total links", value: total },
          { label: `Clicks, last ${analytics.days} days`, value: analytics.total - analytics.scans },
          { label: `QR scans, last ${analytics.days} days`, value: analytics.scans },
        ]}
      />

      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium">Recent links</h2>
          {total > 0 && (
            <Link href="/dashboard/links" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              View all
            </Link>
          )}
        </div>
        {links.length ? (
          links.slice(0, 5).map((link) => (
            <LinkCard key={link.id} link={link} canEdit={canEdit} />
          ))
        ) : (
          <EmptyState title="No links yet" showCreate={canEdit} />
        )}
      </section>
    </div>
  );
}
